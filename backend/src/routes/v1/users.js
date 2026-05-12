'use strict';

const router = require('express').Router();
const { verifyToken, requireRole } = require('../../middleware/auth');
const { getUsers, updateUser, deleteUser } = require('../../controllers/userController');

// All user management routes require admin role
router.use(verifyToken);
router.use(requireRole('admin'));

router.get('/', getUsers);
router.put('/:id/role', updateUser);
router.delete('/:id', deleteUser);

module.exports = router;
