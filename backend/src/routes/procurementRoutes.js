const express = require('express');
const router = express.Router();
const {
  createProcurementOrder,
  getAllOrders,
  getOrderById,
  mdApproveOrder,
  mdRejectOrder,
  markOrderAsPaid
} = require('../controllers/procurementController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

// Create procurement order - procurement_officer, superadmin
router.post('/', authMiddleware, roleMiddleware(['procurement_officer', 'superadmin']), createProcurementOrder);

// Get all procurement orders - procurement_officer, md, accounts, superadmin
router.get('/', authMiddleware, roleMiddleware(['procurement_officer', 'md', 'accounts', 'superadmin']), getAllOrders);

// Get procurement order by ID - procurement_officer, md, accounts, superadmin
router.get('/:id', authMiddleware, roleMiddleware(['procurement_officer', 'md', 'accounts', 'superadmin']), getOrderById);

// MD approve order - md, superadmin
router.patch('/:id/approve', authMiddleware, roleMiddleware(['md', 'superadmin']), mdApproveOrder);

// MD reject order - md, superadmin
router.patch('/:id/reject', authMiddleware, roleMiddleware(['md', 'superadmin']), mdRejectOrder);

// Mark order as paid - accounts, superadmin
router.patch('/:id/pay', authMiddleware, roleMiddleware(['accounts', 'superadmin']), markOrderAsPaid);

module.exports = router;
