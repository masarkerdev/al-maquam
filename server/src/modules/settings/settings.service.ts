/**
 * Settings service — single-row foundation configuration.
 * Always read/written through getOrCreate so exactly one row ever exists.
 */
import { prisma } from '../../config/prisma';

type SettingsInput = {
  name?:        string;
  address?:     string;
  phone?:       string;
  email?:       string;
  monthlyRate?: number;
};

async function getOrCreateRow() {
  const existing = await prisma.setting.findFirst();
  if (existing) return existing;
  return prisma.setting.create({ data: {} });
}

export const settingsService = {
  async get() {
    const s = await getOrCreateRow();
    return {
      name:        s.name,
      address:     s.address ?? '',
      phone:       s.phone ?? '',
      email:       s.email ?? '',
      monthlyRate: Number(s.monthlyRate),
    };
  },

  async update(input: SettingsInput) {
    const current = await getOrCreateRow();
    const s = await prisma.setting.update({
      where: { id: current.id },
      data: {
        ...(input.name        !== undefined ? { name:        input.name }        : {}),
        ...(input.address     !== undefined ? { address:     input.address }     : {}),
        ...(input.phone       !== undefined ? { phone:       input.phone }       : {}),
        ...(input.email       !== undefined ? { email:       input.email }       : {}),
        ...(input.monthlyRate !== undefined ? { monthlyRate: input.monthlyRate } : {}),
      },
    });
    return {
      name:        s.name,
      address:     s.address ?? '',
      phone:       s.phone ?? '',
      email:       s.email ?? '',
      monthlyRate: Number(s.monthlyRate),
    };
  },
};
