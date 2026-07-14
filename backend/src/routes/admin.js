const express = require('express');
const router = express.Router();
const { executeQuery } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/roleGuard');

router.use(authenticate);
router.use(authorize('admin'));

/**
 * GET /api/admin/dashboard
 * Get overall stats and dealings (appointments)
 */
router.get('/dashboard', async (req, res) => {
  try {
    const usersCount = await executeQuery("SELECT COUNT(*) as total FROM Users WHERE role = 'user'");
    const designersCount = await executeQuery("SELECT COUNT(*) as total FROM Users WHERE role = 'designer'");
    const appointmentsCount = await executeQuery("SELECT COUNT(*) as total FROM Appointments");
    
    // Recent Dealings
    const dealings = await executeQuery(`
      SELECT TOP 20 
        a.id as appointment_id,
        a.appointment_date,
        a.status,
        a.room_type,
        a.fee,
        u.name as customer_name,
        u.email as customer_email,
        du.name as designer_name,
        du.email as designer_email
      FROM Appointments a
      JOIN Users u ON a.user_id = u.id
      JOIN Designers d ON a.designer_id = d.id
      JOIN Users du ON d.user_id = du.id
      ORDER BY a.created_at DESC
    `);

    res.json({
      success: true,
      stats: {
        totalUsers: usersCount.recordset[0].total,
        totalDesigners: designersCount.recordset[0].total,
        totalAppointments: appointmentsCount.recordset[0].total
      },
      dealings: dealings.recordset
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load admin dashboard' });
  }
});

/**
 * GET /api/admin/users
 */
router.get('/users', async (req, res) => {
  try {
    const result = await executeQuery("SELECT id, name, email, role, is_active, created_at FROM Users ORDER BY created_at DESC");
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load users' });
  }
});

module.exports = router;
