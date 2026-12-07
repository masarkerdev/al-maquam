import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes';
import userRoutes from '../modules/users/user.routes';
import memberRoutes from '../modules/members/member.routes';
import photoRoutes  from '../modules/members/photo.routes';
import contributionRoutes from '../modules/contributions/contribution.routes';
import expenseRoutes from '../modules/expenses/expense.routes';
import donationRoutes from '../modules/donations/donation.routes';
import noticeRoutes from '../modules/notices/notice.routes';
import meetingRoutes from '../modules/meetings/meeting.routes';
import reportRoutes from '../modules/reports/report.routes';
import dashboardRoutes from '../modules/dashboard/dashboard.routes';
import settingsRoutes from '../modules/settings/settings.routes';
import investmentRoutes from '../modules/investments/investment.routes';
import shareProjectRoutes from '../modules/share-projects/shareProject.routes';

const router = Router();

router.get('/health', (_req, res) => res.json({ success: true, status: 'ok', ts: Date.now() }));

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/members', memberRoutes);
router.use('/members', photoRoutes);
router.use('/contributions', contributionRoutes);
router.use('/expenses', expenseRoutes);
router.use('/donations', donationRoutes);
router.use('/notices', noticeRoutes);
router.use('/meetings', meetingRoutes);
router.use('/reports', reportRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/settings', settingsRoutes);
router.use('/investments', investmentRoutes);
router.use('/share-projects', shareProjectRoutes);

export default router;
