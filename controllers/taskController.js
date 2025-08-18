const Task = require('../models/Task');

exports.createTask = async (req, res) => {
  const { title, assignedTo } = req.body;
  const assignedBy = req.user.id;
  // console.log(req.body)
  // console.log(title, assignedTo, assignedBy)
  // Extract uploaded images from req.files (Cloudinary URLs)
  // const images = req.files.map((file) => file.path);

  try {
    const newTask = new Task({
      title,
      assignedTo,
      assignedBy,
      // images, // Store Cloudinary URLs in the database
    });

    const task = await newTask.save();
    res.status(201).json(task);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};

exports.getUserTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ assignedTo: req.user.id });
    res.json(tasks);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};

exports.completeTask = async (req, res) => {
  const { taskId } = req.params;
  const { note } = req.body;

  try {
    let task = await Task.findById(taskId);
    if (!task) return res.status(404).json({ msg: 'Task not found' });

    if (task.assignedTo.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    task.status = 'completed';
    task.note = note;
    if (req.files && req.files.length > 0) {
      const uploadedImages = await Promise.all(
        req.files.map(async (file) => {
          const result = await cloudinary.uploader.upload(file.path, {
            folder: `tasks/${req.user.id}/${taskId}`,
            resource_type: 'image',
          });
          return result.secure_url; // Store the secure URL of the uploaded image
        })
      );
      task.images = uploadedImages; // Update task images with Cloudinary URLs
    }

    await task.save();
    res.json(task);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};

// Fetch task by ID
exports.getTaskById = async (req, res) => {
  try {
    const taskId = req.params.id;

    // Find the task by ID
    const task = await Task.findById(taskId)
      .populate('assignedTo', 'email username')
      .populate('assignedBy', 'email username');

    if (!task) {
      return res.status(404).json({ msg: 'Task not found' });
    }

    res.json(task);
  } catch (error) {
    console.error('Error fetching task:', error.message);
    res.status(500).send('Server error');
  }
};

// Fetch all tasks (Admin only)
exports.getAllTasks = async (req, res) => {
  try {
    // Check if the requesting user is an admin
    if (!req.user.isAdmin) {
      return res.status(403).json({ msg: 'Access denied. Admins only.' });
    }

    // Fetch all tasks
    const tasks = await Task.find()
      .populate('assignedTo', 'email username')
      .populate('assignedBy', 'email username');
    res.json(tasks);
  } catch (error) {
    console.error('Error fetching tasks:', error.message);
    res.status(500).send('Server error');
  }
};
