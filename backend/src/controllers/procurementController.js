const ProcurementOrder = require('../models/ProcurementOrder');
const User = require('../models/User');

// Create procurement order
const createProcurementOrder = async (req, res) => {
  try {
    const { vendorName, billNumber, billDate, items, gstPercentage, remarks } = req.body;
    const createdBy = req.user.id;

    // Validate items
    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'At least one item is required' });
    }

    // Calculate totals
    let totalAmountBeforeGST = 0;
    let gstTotal = 0;

    const processedItems = items.map(item => {
      const amountBeforeGST = item.quantity * item.pricePerUnit;
      totalAmountBeforeGST += amountBeforeGST;

      if (item.gstApplicable) {
        const itemGST = amountBeforeGST * (gstPercentage / 100);
        gstTotal += itemGST;
        item.gstAmount = itemGST;
      } else {
        item.gstAmount = 0;
      }

      return {
        itemId: item.itemId,
        quantity: item.quantity,
        unit: item.unit,
        pricePerUnit: item.pricePerUnit,
        gstApplicable: item.gstApplicable,
        gstAmount: item.gstAmount,
        totalAmount: amountBeforeGST + item.gstAmount
      };
    });

    const finalAmount = totalAmountBeforeGST + gstTotal;

    const procurementOrder = new ProcurementOrder({
      vendorName,
      billNumber,
      billDate,
      items: processedItems,
      totalAmountBeforeGST,
      gstPercentage: gstPercentage || 5,
      gstTotal,
      finalAmount,
      createdBy,
      remarks
    });

    await procurementOrder.save();

    res.status(201).json({
      message: 'Procurement order created successfully',
      procurementOrder
    });
  } catch (error) {
    res.status(500).json({ message: 'Error creating procurement order', error: error.message });
  }
};

// Get all procurement orders
const getAllOrders = async (req, res) => {
  try {
    const orders = await ProcurementOrder.find()
      .populate('createdBy', 'name email')
      .populate('approvedBy', 'name email')
      .populate('paidBy', 'name email')
      .populate('items.itemId', 'name')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching procurement orders', error: error.message });
  }
};

// Get procurement order by ID
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await ProcurementOrder.findById(id)
      .populate('createdBy', 'name email')
      .populate('approvedBy', 'name email')
      .populate('paidBy', 'name email')
      .populate('items.itemId', 'name unit gstApplicable');

    if (!order) {
      return res.status(404).json({ message: 'Procurement order not found' });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching procurement order', error: error.message });
  }
};

// MD approve order
const mdApproveOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { remarks } = req.body;
    const approvedBy = req.user.id;

    const order = await ProcurementOrder.findById(id);
    if (!order) {
      return res.status(404).json({ message: 'Procurement order not found' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ message: 'Order is not pending' });
    }

    order.status = 'approved';
    order.approvedBy = approvedBy;
    order.approvedAt = new Date();
    order.approvalRemarks = remarks;

    await order.save();

    res.json({
      message: 'Procurement order approved successfully',
      order
    });
  } catch (error) {
    res.status(500).json({ message: 'Error approving procurement order', error: error.message });
  }
};

// MD reject order
const mdRejectOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { remarks } = req.body;
    const rejectedBy = req.user.id;

    const order = await ProcurementOrder.findById(id);
    if (!order) {
      return res.status(404).json({ message: 'Procurement order not found' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ message: 'Order is not pending' });
    }

    order.status = 'rejected';
    order.rejectedBy = rejectedBy;
    order.rejectedAt = new Date();
    order.rejectionRemarks = remarks;

    await order.save();

    res.json({
      message: 'Procurement order rejected successfully',
      order
    });
  } catch (error) {
    res.status(500).json({ message: 'Error rejecting procurement order', error: error.message });
  }
};

// Mark order as paid
const markOrderAsPaid = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentMode, remarks } = req.body;
    const paidBy = req.user.id;

    const order = await ProcurementOrder.findById(id);
    if (!order) {
      return res.status(404).json({ message: 'Procurement order not found' });
    }

    if (order.status !== 'approved') {
      return res.status(400).json({ message: 'Order must be approved before payment' });
    }

    order.status = 'paid';
    order.paidBy = paidBy;
    order.paidAt = new Date();
    order.paymentMode = paymentMode;
    order.paymentRemarks = remarks;

    await order.save();

    res.json({
      message: 'Order marked as paid successfully',
      order
    });
  } catch (error) {
    res.status(500).json({ message: 'Error marking order as paid', error: error.message });
  }
};

module.exports = {
  createProcurementOrder,
  getAllOrders,
  getOrderById,
  mdApproveOrder,
  mdRejectOrder,
  markOrderAsPaid
};
