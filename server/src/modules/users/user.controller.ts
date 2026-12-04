import { asyncHandler } from '../../utils/asyncHandler';
import { ok, created, noContent } from '../../utils/apiResponse';
import { userService } from './user.service';

export const userController = {
  list: asyncHandler(async (req, res) => {
    const { items, meta } = await userService.list(req.query);
    return ok(res, items, 'OK', meta);
  }),
  create: asyncHandler(async (req, res) => {
    const user = await userService.create(req.body);
    return created(res, user, 'User created');
  }),
  update: asyncHandler(async (req, res) => {
    const user = await userService.update(req.params.id, req.body);
    return ok(res, user, 'User updated');
  }),
  resetPassword: asyncHandler(async (req, res) => {
    const user = await userService.resetPassword(req.params.id, req.body.newPassword);
    return ok(res, user, 'Password reset');
  }),
  deactivate: asyncHandler(async (req, res) => {
    await userService.deactivate(req.params.id);
    return noContent(res, 'User deactivated');
  }),
  remove: asyncHandler(async (req, res) => {
    await userService.remove(req.params.id, req.user!.id);
    return noContent(res, 'User deleted');
  }),
};
