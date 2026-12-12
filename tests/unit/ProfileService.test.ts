import { beforeEach, describe, expect, it, vi } from 'vitest'

const profile = vi.hoisted(() => ({
  upsert: vi.fn(),
  updateMany: vi.fn(),
  findUniqueOrThrow: vi.fn(),
  update: vi.fn(),
}))

vi.mock('../../src/lib/prisma', () => ({ prisma: { profile } }))

import {
  ensureProfile,
  parseProfileInput,
  updateOwnProfile,
} from '../../src/services/ProfileService'

describe('ProfileService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    profile.upsert.mockResolvedValue({ id: 'user-1' })
    profile.updateMany.mockResolvedValue({ count: 1 })
    profile.findUniqueOrThrow.mockResolvedValue({ fullName: 'Ana Carolina', phone: '+5511999999999' })
    profile.update.mockResolvedValue({ fullName: 'Ana Carolina', phone: '+5511999999999' })
  })

  it('normaliza telefone brasileiro e mantém campos opcionais', () => {
    expect(parseProfileInput({ phone: '(11) 99999-9999' })).toEqual({ phone: '+5511999999999' })
    expect(parseProfileInput({ fullName: '  Ana Carolina  ' })).toEqual({ fullName: 'Ana Carolina' })
  })

  it('rejeita perfil vazio ou telefone inválido', () => {
    expect(() => parseProfileInput({})).toThrow('Informe nome completo ou telefone.')
    expect(() => parseProfileInput({ phone: '123' })).toThrow()
  })

  it('descarta identificadores declarados pelo cliente', () => {
    expect(parseProfileInput({ fullName: 'Ana Carolina', id: 'outro-usuario' })).toEqual({
      fullName: 'Ana Carolina',
    })
  })

  it('cria o perfil pelo UUID autenticado e sem sobrescrever dados existentes', async () => {
    const result = await ensureProfile('user-1', {
      full_name: 'Ana Carolina',
      phone: '(11) 99999-9999',
    })

    expect(profile.upsert).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      update: {},
      create: { id: 'user-1', fullName: 'Ana Carolina', phone: '+5511999999999' },
    })
    expect(profile.updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: 'user-1', fullName: null },
      data: { fullName: 'Ana Carolina' },
    })
    expect(profile.updateMany).toHaveBeenNthCalledWith(2, {
      where: { id: 'user-1', phone: null },
      data: { phone: '+5511999999999' },
    })
    expect(result).toEqual({ fullName: 'Ana Carolina', phone: '+5511999999999' })
  })

  it('atualiza somente o próprio perfil e retorna a representação persistida', async () => {
    await updateOwnProfile('user-1', { fullName: 'Ana Carolina', phone: '+5511999999999' })

    expect(profile.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { fullName: 'Ana Carolina', phone: '+5511999999999' },
      select: { fullName: true, phone: true },
    })
  })
})
