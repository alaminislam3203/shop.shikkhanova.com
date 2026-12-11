import { NotFound } from '@/server/http/errors';
import * as usersService from '../users/service';

export async function checkUserRisk(userId: number, companyId: string) {
  const user = await usersService.findOneUser(userId, companyId);

  const reasons: string[] = [];
  let score = 0;

  if (user.isBanned) {
    reasons.push('User is banned');
    score = 100;
  } else {
    const successful = user.successfulOrdersCount ?? 0;
    const cancelled = user.cancelledOrdersCount ?? 0;
    const total = successful + cancelled;
    const cancelRate = total > 0 ? cancelled / total : 0;

    if (cancelRate >= 0.5) {
      reasons.push('High cancellation rate (>= 50%)');
      score += 70;
    } else if (cancelRate >= 0.2) {
      reasons.push('Elevated cancellation rate (>= 20%)');
      score += 40;
    }

    if (successful === 0 && cancelled > 0) {
      reasons.push('Only cancellations, no successful orders');
      score += 30;
    }

    if (score > 100) score = 100;
  }

  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone ?? null,
    isBanned: user.isBanned,
    riskScore: score,
    riskReasons: reasons,
  };
}

export async function checkUserRiskByPhone(phone: string, companyId: string) {
  const user = await usersService.findUserByPhone(phone, companyId);
  return checkUserRisk(user.id, companyId);
}

export async function checkUserRiskByEmail(email: string, companyId: string) {
  const user = await usersService.findUserByEmail(email, companyId);
  return checkUserRisk(user.id, companyId);
}

export async function checkUserRiskByName(name: string, companyId: string) {
  const users = await usersService.findUsersByName(name, companyId);
  if (!users.length) throw NotFound('No users found with that name');
  const results = await Promise.all(
    users.map((u) => checkUserRisk(u.id, companyId)),
  );
  return { count: results.length, results };
}

export async function flagUser(
  userId: number,
  companyId: string,
  reason?: string,
) {
  return usersService.banUser(userId, companyId, reason);
}

export async function unflagUser(userId: number, companyId: string) {
  return usersService.unbanUser(userId, companyId);
}
