/**
 * Photo upload route for member profiles.
 * POST /members/:id/photo — upload a photo
 * DELETE /members/:id/photo — remove photo
 */
import { Router } from 'express';
import multer from 'multer';
import { authGuard } from '../../middleware/authGuard';
import { requireStaff } from '../../middleware/rbacGuard';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok } from '../../utils/apiResponse';
import { prisma } from '../../config/prisma';
import { uploadMemberPhoto, deleteMemberPhoto } from '../../utils/cloudinary';
import { AppError } from '../../utils/AppError';

const router = Router();

// Store file in memory (Vercel has no disk)
const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files allowed'));
  },
});

// POST /members/:id/photo
router.post(
  '/:id/photo',
  authGuard,
  requireStaff,
  upload.single('photo'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new AppError(400, 'No photo uploaded', 'BAD_REQUEST');

    const member = await prisma.memberProfile.findUnique({
      where: { id: req.params.id, deletedAt: null },
      select: { membershipNo: true },
    });

    if (!member) throw new AppError(404, 'Member not found', 'NOT_FOUND');

    const photoUrl = await uploadMemberPhoto(req.file.buffer, member.membershipNo);

    await prisma.memberProfile.update({
      where: { id: req.params.id },
      data:  { photoUrl },
    });

    ok(res, { photoUrl }, 'Photo uploaded successfully');
  }),
);

// DELETE /members/:id/photo
router.delete(
  '/:id/photo',
  authGuard,
  requireStaff,
  asyncHandler(async (req, res) => {
    const member = await prisma.memberProfile.findUnique({
      where: { id: req.params.id, deletedAt: null },
      select: { membershipNo: true },
    });

    if (!member) throw new AppError(404, 'Member not found', 'NOT_FOUND');

    await deleteMemberPhoto(member.membershipNo);
    await prisma.memberProfile.update({
      where: { id: req.params.id },
      data:  { photoUrl: null },
    });

    ok(res, null, 'Photo removed');
  }),
);


// POST /members/me/photo — Member uploads their own photo
router.post(
  '/me/photo',
  authGuard,
  upload.single('photo'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new AppError(400, 'No photo uploaded', 'BAD_REQUEST');

    const userId = (req as { user?: { id: string } }).user?.id;
    if (!userId) throw new AppError(401, 'Unauthorized', 'UNAUTHORIZED');

    const member = await prisma.memberProfile.findFirst({
      where: { userId, deletedAt: null },
      select: { id: true, membershipNo: true },
    });

    if (!member) throw new AppError(404, 'Member profile not found', 'NOT_FOUND');

    const photoUrl = await uploadMemberPhoto(req.file.buffer, member.membershipNo);

    await prisma.memberProfile.update({
      where: { id: member.id },
      data:  { photoUrl },
    });

    ok(res, { photoUrl }, 'Photo uploaded successfully');
  }),
);

export default router;
