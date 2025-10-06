const { queryOne } = require('../config/database');

/**
 * Get user by ID with role and company information
 * @param {number} userId - User ID
 * @returns {Object|null} User object or null if not found
 */
const getUserById = async (userId) => {
  try {
    const user = await queryOne(`
      SELECT 
        u.id,
        u.company_id,
        u.role_id,
        u.email,
        u.first_name,
        u.last_name,
        u.first_name_ar,
        u.last_name_ar,
        u.phone,
        u.status,
        u.language,
        u.timezone,
        u.created_at,
        r.name as role_name,
        r.permissions,
        c.name as company_name,
        c.id as companyId
      FROM users u
      JOIN roles r ON u.role_id = r.id
      LEFT JOIN companies c ON u.company_id = c.id
      WHERE u.id = ? AND u.status = 'active'
    `, [userId]);

    if (!user) {
      return null;
    }

    // Parse permissions
    let permissions = [];
    try {
      permissions = JSON.parse(user.permissions || '[]');
    } catch (e) {
      permissions = [];
    }

    return {
      id: user.id,
      companyId: user.companyId,
      roleId: user.role_id,
      email: user.email,
      name: `${user.first_name} ${user.last_name}`.trim(),
      firstName: user.first_name,
      lastName: user.last_name,
      firstNameAr: user.first_name_ar,
      lastNameAr: user.last_name_ar,
      phone: user.phone,
      status: user.status,
      language: user.language,
      timezone: user.timezone,
      createdAt: user.created_at,
      role: user.role_name,
      permissions: permissions,
      company: user.company_name
    };
  } catch (error) {
    console.error('Error getting user by ID:', error);
    return null;
  }
};

/**
 * Get users by company ID
 * @param {number} companyId - Company ID
 * @returns {Array} Array of user objects
 */
const getUsersByCompanyId = async (companyId) => {
  try {
    const { query } = require('../config/database');
    const result = await query(`
      SELECT 
        u.id,
        u.email,
        u.first_name,
        u.last_name,
        r.name as role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.company_id = ? AND u.status = 'active'
      ORDER BY u.first_name, u.last_name
    `, [companyId]);

    return result.rows.map(user => ({
      id: user.id,
      email: user.email,
      name: `${user.first_name} ${user.last_name}`.trim(),
      role: user.role_name
    }));
  } catch (error) {
    console.error('Error getting users by company ID:', error);
    return [];
  }
};

/**
 * Get users by role
 * @param {string} roleName - Role name
 * @param {number} companyId - Company ID (optional)
 * @returns {Array} Array of user objects
 */
const getUsersByRole = async (roleName, companyId = null) => {
  try {
    const { query } = require('../config/database');
    let whereClause = 'WHERE r.name = ? AND u.status = \'active\'';
    let params = [roleName];

    if (companyId) {
      whereClause += ' AND u.company_id = ?';
      params.push(companyId);
    }

    const result = await query(`
      SELECT 
        u.id,
        u.email,
        u.first_name,
        u.last_name,
        u.company_id
      FROM users u
      JOIN roles r ON u.role_id = r.id
      ${whereClause}
      ORDER BY u.first_name, u.last_name
    `, params);

    return result.rows.map(user => ({
      id: user.id,
      email: user.email,
      name: `${user.first_name} ${user.last_name}`.trim(),
      companyId: user.company_id
    }));
  } catch (error) {
    console.error('Error getting users by role:', error);
    return [];
  }
};

/**
 * Check if user exists and is active
 * @param {number} userId - User ID
 * @returns {boolean} True if user exists and is active
 */
const isUserActive = async (userId) => {
  try {
    const user = await queryOne(`
      SELECT id FROM users 
      WHERE id = ? AND status = 'active'
    `, [userId]);

    return !!user;
  } catch (error) {
    console.error('Error checking if user is active:', error);
    return false;
  }
};

module.exports = {
  getUserById,
  getUsersByCompanyId,
  getUsersByRole,
  isUserActive
};