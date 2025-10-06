import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:easy_localization/easy_localization.dart';
import '../../core/models/ticket.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/utils/validators.dart';
import '../../core/theme/app_theme.dart';

class CreateTicketPage extends ConsumerStatefulWidget {
  const CreateTicketPage({super.key});

  @override
  ConsumerState<CreateTicketPage> createState() => _CreateTicketPageState();
}

class _CreateTicketPageState extends ConsumerState<CreateTicketPage>
    with TickerProviderStateMixin {
  final _formKey = GlobalKey<FormState>();
  final _titleController = TextEditingController();
  final _descriptionController = TextEditingController();
  final _scrollController = ScrollController();
  
  late AnimationController _animationController;
  late Animation<double> _fadeAnimation;
  late Animation<Offset> _slideAnimation;
  
  TicketPriority _selectedPriority = TicketPriority.medium;
  String? _selectedCategoryId;
  List<String> _tags = [];
  List<TicketAttachment> _attachments = [];
  bool _isSubmitting = false;

  final List<TicketCategory> _categories = [
    TicketCategory(
      id: 'cat1',
      name: 'Technical Support',
      description: 'Technical issues and bugs',
      color: '#FF5722',
      icon: 'bug_report',
      isActive: true,
      createdAt: DateTime.now(),
      updatedAt: DateTime.now(),
    ),
    TicketCategory(
      id: 'cat2',
      name: 'Feature Request',
      description: 'New feature suggestions',
      color: '#4CAF50',
      icon: 'lightbulb',
      isActive: true,
      createdAt: DateTime.now(),
      updatedAt: DateTime.now(),
    ),
    TicketCategory(
      id: 'cat3',
      name: 'Account Issues',
      description: 'Account and billing related',
      color: '#2196F3',
      icon: 'account_circle',
      isActive: true,
      createdAt: DateTime.now(),
      updatedAt: DateTime.now(),
    ),
  ];

  @override
  void initState() {
    super.initState();
    _initializeAnimations();
  }

  void _initializeAnimations() {
    _animationController = AnimationController(
      duration: const Duration(milliseconds: 800),
      vsync: this,
    );

    _fadeAnimation = Tween<double>(
      begin: 0.0,
      end: 1.0,
    ).animate(CurvedAnimation(
      parent: _animationController,
      curve: const Interval(0.0, 0.6, curve: Curves.easeOut),
    ));

    _slideAnimation = Tween<Offset>(
      begin: const Offset(0, 0.3),
      end: Offset.zero,
    ).animate(CurvedAnimation(
      parent: _animationController,
      curve: const Interval(0.3, 1.0, curve: Curves.easeOut),
    ));

    _animationController.forward();
  }

  @override
  void dispose() {
    _titleController.dispose();
    _descriptionController.dispose();
    _scrollController.dispose();
    _animationController.dispose();
    super.dispose();
  }

  Future<void> _submitTicket() async {
    if (!_formKey.currentState!.validate()) {
      return;
    }

    if (_selectedCategoryId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('create_ticket.select_category'.tr()),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }

    setState(() {
      _isSubmitting = true;
    });

    try {
      // Simulate API call
      await Future.delayed(const Duration(seconds: 2));

      final user = ref.read(currentUserProvider);
      final company = ref.read(currentCompanyProvider);

      final ticket = Ticket(
        id: DateTime.now().millisecondsSinceEpoch.toString(),
        title: _titleController.text.trim(),
        description: _descriptionController.text.trim(),
        status: TicketStatus.open,
        priority: _selectedPriority,
        categoryId: _selectedCategoryId!,
        userId: user?.id ?? '',
        companyId: company?.id ?? '',
        createdAt: DateTime.now(),
        updatedAt: DateTime.now(),
        tags: _tags,
      );

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('create_ticket.success'.tr()),
            backgroundColor: Colors.green,
          ),
        );
        Navigator.of(context).pop(ticket);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('create_ticket.error'.tr(args: [e.toString()])),
            backgroundColor: Colors.red,
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _isSubmitting = false;
        });
      }
    }
  }

  void _addTag(String tag) {
    if (tag.isNotEmpty && !_tags.contains(tag)) {
      setState(() {
        _tags.add(tag);
      });
    }
  }

  void _removeTag(String tag) {
    setState(() {
      _tags.remove(tag);
    });
  }

  void _showAddTagDialog() {
    final tagController = TextEditingController();
    
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('create_ticket.add_tag'.tr()),
        content: TextField(
          controller: tagController,
          decoration: InputDecoration(
            hintText: 'create_ticket.tag_hint'.tr(),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(8.r),
            ),
          ),
          autofocus: true,
          onSubmitted: (value) {
            _addTag(value.trim());
            Navigator.pop(context);
          },
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text('common.cancel'.tr()),
          ),
          ElevatedButton(
            onPressed: () {
              _addTag(tagController.text.trim());
              Navigator.pop(context);
            },
            child: Text('common.add'.tr()),
          ),
        ],
      ),
    );
  }

  void _addAttachment() {
    // Simulate file picker
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (context) => Container(
        decoration: BoxDecoration(
          color: Theme.of(context).colorScheme.surface,
          borderRadius: BorderRadius.vertical(
            top: Radius.circular(20.r),
          ),
        ),
        padding: EdgeInsets.all(24.w),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              'create_ticket.add_attachment'.tr(),
              style: TextStyle(
                fontSize: 18.sp,
                fontWeight: FontWeight.w600,
              ),
            ),
            SizedBox(height: 24.h),
            ListTile(
              leading: const Icon(Icons.photo_library),
              title: Text('create_ticket.from_gallery'.tr()),
              onTap: () {
                Navigator.pop(context);
                _simulateFileSelection('image');
              },
            ),
            ListTile(
              leading: const Icon(Icons.camera_alt),
              title: Text('create_ticket.from_camera'.tr()),
              onTap: () {
                Navigator.pop(context);
                _simulateFileSelection('camera');
              },
            ),
            ListTile(
              leading: const Icon(Icons.insert_drive_file),
              title: Text('create_ticket.from_files'.tr()),
              onTap: () {
                Navigator.pop(context);
                _simulateFileSelection('file');
              },
            ),
          ],
        ),
      ),
    );
  }

  void _simulateFileSelection(String type) {
    // Simulate file selection
    final attachment = TicketAttachment(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      ticketId: '',
      fileName: type == 'image' ? 'screenshot.png' : 
                type == 'camera' ? 'photo.jpg' : 'document.pdf',
      fileSize: 1024000,
      mimeType: type == 'image' || type == 'camera' ? 'image/jpeg' : 'application/pdf',
      url: '',
      uploadedBy: ref.read(currentUserProvider)?.id ?? '',
      createdAt: DateTime.now(),
    );

    setState(() {
      _attachments.add(attachment);
    });
  }

  void _removeAttachment(TicketAttachment attachment) {
    setState(() {
      _attachments.remove(attachment);
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('create_ticket.title'.tr()),
        actions: [
          TextButton(
            onPressed: _isSubmitting ? null : _submitTicket,
            child: _isSubmitting
                ? SizedBox(
                    width: 20.w,
                    height: 20.w,
                    child: const CircularProgressIndicator(strokeWidth: 2),
                  )
                : Text(
                    'create_ticket.submit'.tr(),
                    style: TextStyle(
                      color: Theme.of(context).colorScheme.primary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
          ),
        ],
      ),
      body: AnimatedBuilder(
        animation: _animationController,
        builder: (context, child) {
          return FadeTransition(
            opacity: _fadeAnimation,
            child: SlideTransition(
              position: _slideAnimation,
              child: Form(
                key: _formKey,
                child: SingleChildScrollView(
                  controller: _scrollController,
                  padding: EdgeInsets.all(16.w),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // Title field
                      _buildSectionTitle('create_ticket.title_label'.tr()),
                      SizedBox(height: 8.h),
                      TextFormField(
                        controller: _titleController,
                        decoration: InputDecoration(
                          hintText: 'create_ticket.title_hint'.tr(),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12.r),
                          ),
                        ),
                        validator: Validators.required,
                        textInputAction: TextInputAction.next,
                      ),
                      
                      SizedBox(height: 24.h),
                      
                      // Category selection
                      _buildSectionTitle('create_ticket.category'.tr()),
                      SizedBox(height: 8.h),
                      _buildCategorySelection(),
                      
                      SizedBox(height: 24.h),
                      
                      // Priority selection
                      _buildSectionTitle('create_ticket.priority'.tr()),
                      SizedBox(height: 8.h),
                      _buildPrioritySelection(),
                      
                      SizedBox(height: 24.h),
                      
                      // Description field
                      _buildSectionTitle('create_ticket.description'.tr()),
                      SizedBox(height: 8.h),
                      TextFormField(
                        controller: _descriptionController,
                        decoration: InputDecoration(
                          hintText: 'create_ticket.description_hint'.tr(),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12.r),
                          ),
                          alignLabelWithHint: true,
                        ),
                        maxLines: 5,
                        validator: Validators.required,
                        textInputAction: TextInputAction.newline,
                      ),
                      
                      SizedBox(height: 24.h),
                      
                      // Tags section
                      _buildSectionTitle('create_ticket.tags'.tr()),
                      SizedBox(height: 8.h),
                      _buildTagsSection(),
                      
                      SizedBox(height: 24.h),
                      
                      // Attachments section
                      _buildSectionTitle('create_ticket.attachments'.tr()),
                      SizedBox(height: 8.h),
                      _buildAttachmentsSection(),
                      
                      SizedBox(height: 32.h),
                      
                      // Submit button
                      ElevatedButton(
                        onPressed: _isSubmitting ? null : _submitTicket,
                        style: ElevatedButton.styleFrom(
                          padding: EdgeInsets.symmetric(vertical: 16.h),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12.r),
                          ),
                        ),
                        child: _isSubmitting
                            ? Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  SizedBox(
                                    width: 20.w,
                                    height: 20.w,
                                    child: const CircularProgressIndicator(
                                      strokeWidth: 2,
                                      valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                                    ),
                                  ),
                                  SizedBox(width: 12.w),
                                  Text(
                                    'create_ticket.submitting'.tr(),
                                    style: TextStyle(fontSize: 16.sp),
                                  ),
                                ],
                              )
                            : Text(
                                'create_ticket.submit'.tr(),
                                style: TextStyle(
                                  fontSize: 16.sp,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildSectionTitle(String title) {
    return Text(
      title,
      style: TextStyle(
        fontSize: 16.sp,
        fontWeight: FontWeight.w600,
        color: Theme.of(context).colorScheme.onSurface,
      ),
    );
  }

  Widget _buildCategorySelection() {
    return Column(
      children: _categories.map((category) {
        final isSelected = _selectedCategoryId == category.id;
        
        return Container(
          margin: EdgeInsets.only(bottom: 8.h),
          child: InkWell(
            onTap: () {
              setState(() {
                _selectedCategoryId = category.id;
              });
            },
            borderRadius: BorderRadius.circular(12.r),
            child: Container(
              padding: EdgeInsets.all(16.w),
              decoration: BoxDecoration(
                border: Border.all(
                  color: isSelected
                      ? Theme.of(context).colorScheme.primary
                      : Theme.of(context).colorScheme.outline.withOpacity(0.3),
                  width: isSelected ? 2 : 1,
                ),
                borderRadius: BorderRadius.circular(12.r),
                color: isSelected
                    ? Theme.of(context).colorScheme.primary.withOpacity(0.05)
                    : null,
              ),
              child: Row(
                children: [
                  Container(
                    width: 40.w,
                    height: 40.w,
                    decoration: BoxDecoration(
                      color: Color(int.parse(category.color.replaceFirst('#', '0xFF')))
                          .withOpacity(0.1),
                      borderRadius: BorderRadius.circular(10.r),
                    ),
                    child: Icon(
                      _getCategoryIcon(category.icon),
                      color: Color(int.parse(category.color.replaceFirst('#', '0xFF'))),
                      size: 20.w,
                    ),
                  ),
                  SizedBox(width: 16.w),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          category.name,
                          style: TextStyle(
                            fontSize: 16.sp,
                            fontWeight: FontWeight.w500,
                            color: Theme.of(context).colorScheme.onSurface,
                          ),
                        ),
                        SizedBox(height: 4.h),
                        Text(
                          category.description,
                          style: TextStyle(
                            fontSize: 14.sp,
                            color: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (isSelected)
                    Icon(
                      Icons.check_circle,
                      color: Theme.of(context).colorScheme.primary,
                      size: 24.w,
                    ),
                ],
              ),
            ),
          ),
        );
      }).toList(),
    );
  }

  IconData _getCategoryIcon(String iconName) {
    switch (iconName) {
      case 'bug_report':
        return Icons.bug_report;
      case 'lightbulb':
        return Icons.lightbulb;
      case 'account_circle':
        return Icons.account_circle;
      default:
        return Icons.help;
    }
  }

  Widget _buildPrioritySelection() {
    return Row(
      children: TicketPriority.values.map((priority) {
        final isSelected = _selectedPriority == priority;
        final color = AppTheme.getPriorityColor(priority.name);
        
        return Expanded(
          child: Container(
            margin: EdgeInsets.only(right: priority != TicketPriority.values.last ? 8.w : 0),
            child: InkWell(
              onTap: () {
                setState(() {
                  _selectedPriority = priority;
                });
              },
              borderRadius: BorderRadius.circular(12.r),
              child: Container(
                padding: EdgeInsets.symmetric(vertical: 16.h),
                decoration: BoxDecoration(
                  border: Border.all(
                    color: isSelected ? color : Theme.of(context).colorScheme.outline.withOpacity(0.3),
                    width: isSelected ? 2 : 1,
                  ),
                  borderRadius: BorderRadius.circular(12.r),
                  color: isSelected ? color.withOpacity(0.05) : null,
                ),
                child: Column(
                  children: [
                    Icon(
                      _getPriorityIcon(priority),
                      color: isSelected ? color : Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
                      size: 24.w,
                    ),
                    SizedBox(height: 8.h),
                    Text(
                      priority.displayName.tr(),
                      style: TextStyle(
                        fontSize: 12.sp,
                        fontWeight: isSelected ? FontWeight.w600 : FontWeight.w500,
                        color: isSelected ? color : Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      }).toList(),
    );
  }

  IconData _getPriorityIcon(TicketPriority priority) {
    switch (priority) {
      case TicketPriority.low:
        return Icons.keyboard_arrow_down;
      case TicketPriority.medium:
        return Icons.remove;
      case TicketPriority.high:
        return Icons.keyboard_arrow_up;
      case TicketPriority.critical:
        return Icons.priority_high;
    }
  }

  Widget _buildTagsSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (_tags.isNotEmpty) ...[
          Wrap(
            spacing: 8.w,
            runSpacing: 8.h,
            children: _tags.map((tag) {
              return Chip(
                label: Text(tag),
                deleteIcon: const Icon(Icons.close, size: 18),
                onDeleted: () => _removeTag(tag),
                backgroundColor: Theme.of(context).colorScheme.primary.withOpacity(0.1),
                labelStyle: TextStyle(
                  color: Theme.of(context).colorScheme.primary,
                  fontSize: 12.sp,
                ),
              );
            }).toList(),
          ),
          SizedBox(height: 12.h),
        ],
        OutlinedButton.icon(
          onPressed: _showAddTagDialog,
          icon: const Icon(Icons.add),
          label: Text('create_ticket.add_tag'.tr()),
          style: OutlinedButton.styleFrom(
            padding: EdgeInsets.symmetric(
              horizontal: 16.w,
              vertical: 12.h,
            ),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(8.r),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildAttachmentsSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (_attachments.isNotEmpty) ...[
          ..._attachments.map((attachment) {
            return Container(
              margin: EdgeInsets.only(bottom: 8.h),
              child: Card(
                elevation: 1,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(8.r),
                ),
                child: ListTile(
                  leading: Icon(
                    _getFileIcon(attachment.mimeType),
                    color: Theme.of(context).colorScheme.primary,
                  ),
                  title: Text(
                    attachment.fileName,
                    style: TextStyle(fontSize: 14.sp),
                  ),
                  subtitle: Text(
                    '${(attachment.fileSize / 1024).toStringAsFixed(1)} KB',
                    style: TextStyle(fontSize: 12.sp),
                  ),
                  trailing: IconButton(
                    icon: const Icon(Icons.close),
                    onPressed: () => _removeAttachment(attachment),
                  ),
                ),
              ),
            );
          }),
          SizedBox(height: 12.h),
        ],
        OutlinedButton.icon(
          onPressed: _addAttachment,
          icon: const Icon(Icons.attach_file),
          label: Text('create_ticket.add_attachment'.tr()),
          style: OutlinedButton.styleFrom(
            padding: EdgeInsets.symmetric(
              horizontal: 16.w,
              vertical: 12.h,
            ),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(8.r),
            ),
          ),
        ),
      ],
    );
  }

  IconData _getFileIcon(String mimeType) {
    if (mimeType.startsWith('image/')) {
      return Icons.image;
    } else if (mimeType.startsWith('video/')) {
      return Icons.video_file;
    } else if (mimeType.startsWith('audio/')) {
      return Icons.audio_file;
    } else if (mimeType.contains('pdf')) {
      return Icons.picture_as_pdf;
    } else if (mimeType.contains('document') || mimeType.contains('word')) {
      return Icons.description;
    } else if (mimeType.contains('spreadsheet') || mimeType.contains('excel')) {
      return Icons.table_chart;
    } else {
      return Icons.insert_drive_file;
    }
  }
}