const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { param, query, validationResult } = require('express-validator');
const { query: dbQuery, queryOne } = require('../config/database');
const { authenticateToken: requireAuth, requireCompanyAccess } = require('../middleware/auth');
const { validateFileUpload, generateSecureFilename } = require('../utils/helpers');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', req.user.company_id.toString());
    
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const secureFilename = generateSecureFilename(file.originalname);
    cb(null, secureFilename);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB default limit
    files: 10 // Maximum 10 files per request
  },
  fileFilter: (req, file, cb) => {
    try {
      const validation = validateFileUpload(file);
      if (!validation.isValid) {
        return cb(new Error(validation.error));
      }
      cb(null, true);
    } catch (error) {
      cb(error);
    }
  }
});

/**
 * Upload files
 * POST /api/v1/uploads
 */
router.post('/', [
  requireAuth,
  requireCompanyAccess,
  upload.array('files', 10)
], async (req, res) => {
  try {
    const { ticket_id, description } = req.body;
    const files = req.files;

    if (!files || files.length === 0) {
      return res.status(400).json({
        error: 'No files uploaded',
        error_ar: 'لم يتم رفع أي ملفات'
      });
    }

    // Validate ticket access if ticket_id is provided
    if (ticket_id) {
      const ticket = await queryOne(`
        SELECT id, client_id, technician_id, company_id 
        FROM tickets 
        WHERE id = ? AND company_id = ?
      `, [ticket_id, req.user.company_id]);

      if (!ticket) {
        return res.status(404).json({
          error: 'Ticket not found',
          error_ar: 'التذكرة غير موجودة'
        });
      }

      // Check access permissions
      const userRole = req.user.role;
      if (userRole === 'Client' && ticket.client_id !== req.user.id) {
        return res.status(403).json({
          error: 'Access denied',
          error_ar: 'تم رفض الوصول'
        });
      }
      if (userRole === 'Technician' && ticket.technician_id !== req.user.id) {
        return res.status(403).json({
          error: 'Access denied',
          error_ar: 'تم رفض الوصول'
        });
      }
    }

    const uploadedFiles = [];

    // Process each uploaded file
    for (const file of files) {
      try {
        // Save file information to database
        const result = await dbQuery(`
          INSERT INTO attachments (
            filename, original_filename, file_path, file_size, mime_type,
            ticket_id, uploaded_by, company_id, description, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
        `, [
          file.filename,
          file.originalname,
          file.path,
          file.size,
          file.mimetype,
          ticket_id || null,
          req.user.id,
          req.user.company_id,
          description || null
        ]);

        uploadedFiles.push({
          id: result.insertId,
          filename: file.filename,
          original_filename: file.originalname,
          file_size: file.size,
          mime_type: file.mimetype,
          upload_url: `/api/v1/uploads/${result.insertId}`
        });

      } catch (dbError) {
        console.error('Database error for file:', file.filename, dbError);
        // Clean up the uploaded file if database insert fails
        try {
          await fs.unlink(file.path);
        } catch (unlinkError) {
          console.error('Failed to clean up file:', unlinkError);
        }
      }
    }

    if (uploadedFiles.length === 0) {
      return res.status(500).json({
        error: 'Failed to save uploaded files',
        error_ar: 'فشل في حفظ الملفات المرفوعة'
      });
    }

    // If files are attached to a ticket, add a ticket update
    if (ticket_id && uploadedFiles.length > 0) {
      await dbQuery(`
        INSERT INTO ticket_updates (
          ticket_id, user_id, update_type, message, created_at
        ) VALUES (?, ?, 'file_upload', ?, NOW())
      `, [
        ticket_id,
        req.user.id,
        `Uploaded ${uploadedFiles.length} file(s): ${uploadedFiles.map(f => f.original_filename).join(', ')}`
      ]);

      // Update ticket's updated_at timestamp
      await dbQuery(`
        UPDATE tickets SET updated_at = NOW() WHERE id = ?
      `, [ticket_id]);
    }

    res.json({
      success: true,
      message: `Successfully uploaded ${uploadedFiles.length} file(s)`,
      message_ar: `تم رفع ${uploadedFiles.length} ملف بنجاح`,
      data: uploadedFiles
    });

  } catch (error) {
    console.error('File upload error:', error);
    
    // Clean up uploaded files on error
    if (req.files) {
      for (const file of req.files) {
        try {
          await fs.unlink(file.path);
        } catch (unlinkError) {
          console.error('Failed to clean up file:', unlinkError);
        }
      }
    }

    res.status(500).json({
      error: 'File upload failed',
      error_ar: 'فشل في رفع الملف'
    });
  }
});

/**
 * Get file information
 * GET /api/v1/uploads/:id
 */
router.get('/:id', [
  requireAuth,
  requireCompanyAccess,
  param('id').isInt().withMessage('File ID must be an integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من صحة البيانات',
        details: errors.array()
      });
    }

    const fileId = req.params.id;
    const companyId = req.user.company_id;

    const file = await queryOne(`
      SELECT 
        a.id, a.filename, a.original_filename, a.file_size, a.mime_type,
        a.ticket_id, a.description, a.created_at,
        u.name as uploaded_by_name,
        t.ticket_number
      FROM attachments a
      LEFT JOIN users u ON a.uploaded_by = u.id
      LEFT JOIN tickets t ON a.ticket_id = t.id
      WHERE a.id = ? AND a.company_id = ?
    `, [fileId, companyId]);

    if (!file) {
      return res.status(404).json({
        error: 'File not found',
        error_ar: 'الملف غير موجود'
      });
    }

    // Check access permissions for ticket files
    if (file.ticket_id) {
      const ticket = await queryOne(`
        SELECT client_id, technician_id 
        FROM tickets 
        WHERE id = ?
      `, [file.ticket_id]);

      const userRole = req.user.role;
      if (userRole === 'Client' && ticket.client_id !== req.user.id) {
        return res.status(403).json({
          error: 'Access denied',
          error_ar: 'تم رفض الوصول'
        });
      }
      if (userRole === 'Technician' && ticket.technician_id !== req.user.id) {
        return res.status(403).json({
          error: 'Access denied',
          error_ar: 'تم رفض الوصول'
        });
      }
    }

    res.json({
      success: true,
      data: file
    });

  } catch (error) {
    console.error('Get file info error:', error);
    res.status(500).json({
      error: 'Failed to fetch file information',
      error_ar: 'فشل في جلب معلومات الملف'
    });
  }
});

/**
 * Download file
 * GET /api/v1/uploads/:id/download
 */
router.get('/:id/download', [
  requireAuth,
  requireCompanyAccess,
  param('id').isInt().withMessage('File ID must be an integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من صحة البيانات',
        details: errors.array()
      });
    }

    const fileId = req.params.id;
    const companyId = req.user.company_id;

    const file = await queryOne(`
      SELECT 
        a.filename, a.original_filename, a.file_path, a.mime_type, a.ticket_id
      FROM attachments a
      WHERE a.id = ? AND a.company_id = ?
    `, [fileId, companyId]);

    if (!file) {
      return res.status(404).json({
        error: 'File not found',
        error_ar: 'الملف غير موجود'
      });
    }

    // Check access permissions for ticket files
    if (file.ticket_id) {
      const ticket = await queryOne(`
        SELECT client_id, technician_id 
        FROM tickets 
        WHERE id = ?
      `, [file.ticket_id]);

      const userRole = req.user.role;
      if (userRole === 'Client' && ticket.client_id !== req.user.id) {
        return res.status(403).json({
          error: 'Access denied',
          error_ar: 'تم رفض الوصول'
        });
      }
      if (userRole === 'Technician' && ticket.technician_id !== req.user.id) {
        return res.status(403).json({
          error: 'Access denied',
          error_ar: 'تم رفض الوصول'
        });
      }
    }

    // Check if file exists on disk
    try {
      await fs.access(file.file_path);
    } catch (error) {
      return res.status(404).json({
        error: 'File not found on disk',
        error_ar: 'الملف غير موجود على القرص'
      });
    }

    // Set appropriate headers for download
    res.setHeader('Content-Type', file.mime_type);
    res.setHeader('Content-Disposition', `attachment; filename="${file.original_filename}"`);
    
    // Stream the file
    res.sendFile(path.resolve(file.file_path));

  } catch (error) {
    console.error('File download error:', error);
    res.status(500).json({
      error: 'Failed to download file',
      error_ar: 'فشل في تحميل الملف'
    });
  }
});

/**
 * Delete file
 * DELETE /api/v1/uploads/:id
 */
router.delete('/:id', [
  requireAuth,
  requireCompanyAccess,
  param('id').isInt().withMessage('File ID must be an integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من صحة البيانات',
        details: errors.array()
      });
    }

    const fileId = req.params.id;
    const companyId = req.user.company_id;

    const file = await queryOne(`
      SELECT 
        a.filename, a.original_filename, a.file_path, a.ticket_id, a.uploaded_by
      FROM attachments a
      WHERE a.id = ? AND a.company_id = ?
    `, [fileId, companyId]);

    if (!file) {
      return res.status(404).json({
        error: 'File not found',
        error_ar: 'الملف غير موجود'
      });
    }

    // Check permissions - only file uploader, ticket owner, or admin can delete
    const userRole = req.user.role;
    let canDelete = false;

    if (userRole === 'Company Admin') {
      canDelete = true;
    } else if (file.uploaded_by === req.user.id) {
      canDelete = true;
    } else if (file.ticket_id) {
      const ticket = await queryOne(`
        SELECT client_id, technician_id 
        FROM tickets 
        WHERE id = ?
      `, [file.ticket_id]);

      if (userRole === 'Client' && ticket.client_id === req.user.id) {
        canDelete = true;
      } else if (userRole === 'Technician' && ticket.technician_id === req.user.id) {
        canDelete = true;
      }
    }

    if (!canDelete) {
      return res.status(403).json({
        error: 'Access denied',
        error_ar: 'تم رفض الوصول'
      });
    }

    // Delete file from database
    await dbQuery(`
      DELETE FROM attachments WHERE id = ?
    `, [fileId]);

    // Delete file from disk
    try {
      await fs.unlink(file.file_path);
    } catch (error) {
      console.error('Failed to delete file from disk:', error);
      // Continue even if file deletion fails - database record is already deleted
    }

    // Add ticket update if file was attached to a ticket
    if (file.ticket_id) {
      await dbQuery(`
        INSERT INTO ticket_updates (
          ticket_id, user_id, update_type, message, created_at
        ) VALUES (?, ?, 'file_delete', ?, NOW())
      `, [
        file.ticket_id,
        req.user.id,
        `Deleted file: ${file.original_filename}`
      ]);

      // Update ticket's updated_at timestamp
      await dbQuery(`
        UPDATE tickets SET updated_at = NOW() WHERE id = ?
      `, [file.ticket_id]);
    }

    res.json({
      success: true,
      message: 'File deleted successfully',
      message_ar: 'تم حذف الملف بنجاح'
    });

  } catch (error) {
    console.error('File delete error:', error);
    res.status(500).json({
      error: 'Failed to delete file',
      error_ar: 'فشل في حذف الملف'
    });
  }
});

/**
 * Get files for a ticket
 * GET /api/v1/uploads/ticket/:ticketId
 */
router.get('/ticket/:ticketId', [
  requireAuth,
  requireCompanyAccess,
  param('ticketId').isInt().withMessage('Ticket ID must be an integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من صحة البيانات',
        details: errors.array()
      });
    }

    const ticketId = req.params.ticketId;
    const companyId = req.user.company_id;

    // Check ticket access
    const ticket = await queryOne(`
      SELECT client_id, technician_id 
      FROM tickets 
      WHERE id = ? AND company_id = ?
    `, [ticketId, companyId]);

    if (!ticket) {
      return res.status(404).json({
        error: 'Ticket not found',
        error_ar: 'التذكرة غير موجودة'
      });
    }

    // Check access permissions
    const userRole = req.user.role;
    if (userRole === 'Client' && ticket.client_id !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied',
        error_ar: 'تم رفض الوصول'
      });
    }
    if (userRole === 'Technician' && ticket.technician_id !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied',
        error_ar: 'تم رفض الوصول'
      });
    }

    // Get ticket files
    const files = await dbQuery(`
      SELECT 
        a.id, a.filename, a.original_filename, a.file_size, a.mime_type,
        a.description, a.created_at,
        u.name as uploaded_by_name
      FROM attachments a
      LEFT JOIN users u ON a.uploaded_by = u.id
      WHERE a.ticket_id = ? AND a.company_id = ?
      ORDER BY a.created_at DESC
    `, [ticketId, companyId]);

    res.json({
      success: true,
      data: files.rows
    });

  } catch (error) {
    console.error('Get ticket files error:', error);
    res.status(500).json({
      error: 'Failed to fetch ticket files',
      error_ar: 'فشل في جلب ملفات التذكرة'
    });
  }
});

/**
 * Get upload statistics
 * GET /api/v1/uploads/stats
 */
router.get('/stats', [
  requireAuth,
  requireCompanyAccess
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const userRole = req.user.role;

    let whereCondition = 'WHERE company_id = ?';
    let queryParams = [companyId];

    // Add role-based filters
    if (userRole === 'Client') {
      whereCondition += ' AND uploaded_by = ?';
      queryParams.push(req.user.id);
    } else if (userRole === 'Technician') {
      whereCondition += ` AND (uploaded_by = ? OR ticket_id IN (
        SELECT id FROM tickets WHERE technician_id = ? AND company_id = ?
      ))`;
      queryParams.push(req.user.id, req.user.id, companyId);
    }

    const stats = await queryOne(`
      SELECT 
        COUNT(*) as total_files,
        SUM(file_size) as total_size,
        COUNT(CASE WHEN ticket_id IS NOT NULL THEN 1 END) as ticket_files,
        COUNT(CASE WHEN ticket_id IS NULL THEN 1 END) as standalone_files,
        COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 END) as files_this_month
      FROM attachments
      ${whereCondition}
    `, queryParams);

    // Get file type breakdown
    const fileTypes = await dbQuery(`
      SELECT 
        SUBSTRING_INDEX(mime_type, '/', 1) as file_category,
        COUNT(*) as count,
        SUM(file_size) as total_size
      FROM attachments
      ${whereCondition}
      GROUP BY SUBSTRING_INDEX(mime_type, '/', 1)
      ORDER BY count DESC
    `, queryParams);

    res.json({
      success: true,
      data: {
        stats,
        file_types: fileTypes.rows
      }
    });

  } catch (error) {
    console.error('Upload stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch upload statistics',
      error_ar: 'فشل في جلب إحصائيات الرفع'
    });
  }
});

module.exports = router;