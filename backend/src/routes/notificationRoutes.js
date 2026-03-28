const express = require('express');
const router = express.Router();
const { Notification } = require('../models');
const { authMiddleware } = require('../middlewares/auth');

// Récupérer les notifications de l'utilisateur
router.get('/', authMiddleware, async (req, res) => {
  try {
    const notifications = await Notification.findAll({
      where: { user_id: req.user.id },
      order: [['createdAt', 'DESC']],
      limit: 50
    });
    res.json({ success: true, notifications });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Marquer comme lu
router.put('/:id/read', authMiddleware, async (req, res) => {
  try {
    await Notification.update(
      { is_read: true },
      { where: { id: req.params.id, user_id: req.user.id } }
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
// Supprimer toutes les notifications
router.delete('/clear-all', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const deleted = await Notification.destroy({ where: { user_id: userId } });
    res.json({ success: true, message: `Deleted ${deleted} notifications` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
// Marquer tout comme lu
// Marquer tout comme lu
router.put('/read-all', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    
    console.log('📝 Mark all as read for user:', userId);
    
    const [updatedCount] = await Notification.update(
      { is_read: true },
      { where: { user_id: userId, is_read: false } }
    );
    
    console.log(`✅ Updated ${updatedCount} notifications`);
    
    // ✅ RETOURNE UNE RÉPONSE JSON
    res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
      updatedCount: updatedCount
    });
    
  } catch (error) {
    console.error('❌ Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;