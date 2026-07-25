import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('E-mail inválido.'),
  password: z.string().min(1, 'Informe a senha.'),
  remember: z.boolean().optional(),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Mínimo de 8 caracteres.'),
  fullName: z.string().min(2).max(120),
  company: z.string().max(120).optional(),
});

export const messageSchema = z.object({
  text: z.string().min(1, 'Mensagem vazia.').max(2000),
});

export const requestSchema = z.object({
  title: z.string().min(2).max(140),
  desc: z.string().min(2).max(2000),
  category: z.string().max(60).default('Alteração'),
  priority: z.enum(['Baixa', 'Média', 'Alta']).default('Média'),
});

export const profileSchema = z.object({
  fullName: z.string().min(2).max(120),
  company: z.string().max(120).optional().default(''),
  email: z.string().email(),
  phone: z.string().max(40).optional().default(''),
  password: z.string().min(8).max(200).optional().or(z.literal('')),
});

export const settingsSchema = z.object({
  notifyEmail: z.boolean().optional(),
  notifyPush: z.boolean().optional(),
  theme: z.enum(['dark', 'light']).optional(),
  language: z.string().max(10).optional(),
});
