'use client'

import React, { useState } from 'react'
import { Plus, Shield, Trash2, UserCheck } from 'lucide-react'
import { toast } from 'sonner'
import { deleteCollectionDoc, saveCollectionDoc } from '../_lib/api'
import { Button } from '../_components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../_components/ui/card'
import { Badge } from '../_components/ui/badge'
import { Input } from '../_components/ui/input'
import { Label } from '../_components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../_components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../_components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../_components/ui/table'
import { Alert } from '../_components/ui/alert'

export interface UserDoc {
  id: string
  email: string
  role: 'admin' | 'manager'
  updatedAt: string
}

export function UsersWorkspace({
  initialUsers,
  currentUserId,
  openNewOnMount = false,
}: {
  initialUsers: UserDoc[]
  currentUserId: string
  openNewOnMount?: boolean
}) {
  const [users, setUsers] = useState<UserDoc[]>(initialUsers)
  const [dialogOpen, setDialogOpen] = useState(openNewOnMount)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'admin' | 'manager'>('manager')
  const [creating, setCreating] = useState(false)

  const adminsCount = users.filter((u) => u.role === 'admin').length
  const managersCount = users.filter((u) => u.role === 'manager').length

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      const created = await saveCollectionDoc<Record<string, unknown>>('users', null, {
        email: email.trim(),
        password,
        role,
      })
      const next: UserDoc = {
        id: String(created.id),
        email: String(created.email),
        role: created.role === 'admin' ? 'admin' : 'manager',
        updatedAt: String(created.updatedAt ?? new Date().toISOString()),
      }
      setUsers((prev) => [next, ...prev])
      setEmail('')
      setPassword('')
      setRole('manager')
      setDialogOpen(false)
      toast.success('Account created')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create account')
    } finally {
      setCreating(false)
    }
  }

  const handleRoleChange = async (user: UserDoc, nextRole: 'admin' | 'manager') => {
    const prevRole = user.role
    setUsers((list) => list.map((u) => (u.id === user.id ? { ...u, role: nextRole } : u)))
    try {
      await saveCollectionDoc('users', user.id, { role: nextRole })
      toast.success(`Updated ${user.email} to ${nextRole}`)
    } catch (err) {
      setUsers((list) => list.map((u) => (u.id === user.id ? { ...u, role: prevRole } : u)))
      toast.error(err instanceof Error ? err.message : 'Unable to update role')
    }
  }

  const handleDelete = async (user: UserDoc) => {
    if (user.id === currentUserId) {
      toast.error('You cannot delete your own active account')
      return
    }
    try {
      await deleteCollectionDoc('users', user.id)
      setUsers((list) => list.filter((u) => u.id !== user.id))
      toast.success('Account removed')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete account')
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Total Accounts</CardDescription>
            <CardTitle className="text-2xl">{users.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Administrators</CardDescription>
            <CardTitle className="text-2xl">{adminsCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Content Managers</CardDescription>
            <CardTitle className="text-2xl">{managersCount}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Alert>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-medium text-zinc-950">Administrator-Provisioned Access</p>
            <p className="text-xs text-zinc-600">
              Managers can edit all website content and Site Settings, but cannot view or manage user accounts.
            </p>
          </div>
          <Button type="button" variant="brand" size="sm" onClick={() => setDialogOpen(true)} className="shrink-0">
            <Plus className="h-4 w-4" />
            Create Manager Account
          </Button>
        </div>
      </Alert>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => {
              const isSelf = user.id === currentUserId
              return (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-zinc-950">{user.email}</span>
                      {isSelf && <Badge variant="outline">You</Badge>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Select
                      value={user.role}
                      disabled={isSelf}
                      onValueChange={(v: 'admin' | 'manager') => void handleRoleChange(user, v)}
                    >
                      <SelectTrigger className="w-40 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="manager">
                          <span className="inline-flex items-center gap-1.5">
                            <UserCheck className="h-3.5 w-3.5" /> Manager
                          </span>
                        </SelectItem>
                        <SelectItem value="admin">
                          <span className="inline-flex items-center gap-1.5">
                            <Shield className="h-3.5 w-3.5 text-[#FF6A13]" /> Administrator
                          </span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-xs text-zinc-500">
                    {new Date(user.updatedAt).toLocaleDateString('en-IN')}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-red-600"
                      disabled={isSelf}
                      onClick={() => void handleDelete(user)}
                      aria-label={`Delete ${user.email}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Team Account</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-user-email">Work Email</Label>
              <Input
                id="new-user-email"
                type="email"
                required
                placeholder="teammate@pakharsangve.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-user-password">Temporary Password</Label>
              <Input
                id="new-user-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={role} onValueChange={(v: 'admin' | 'manager') => setRole(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="manager">Manager (Content & Settings only)</SelectItem>
                  <SelectItem value="admin">Administrator (Full access + Users)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="brand" disabled={creating}>
                {creating ? 'Creating…' : 'Create Account'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
