"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { CircleSlash, MailPlus, MoreHorizontal, Pencil, PlayCircle, Plus, UserCog, UserX, Users } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { employmentStatus, roleLabel } from "@/lib/labels";
import { applyServerErrors, useApiMutation, useEmployeeOptions, useStaffUsers } from "@/lib/queries";
import { optionalPhone } from "@/lib/validation";
import { refId, type Invitation, type StaffUser } from "@/lib/types";
import { RequirePerm } from "@/components/shell/guard";
import { InvitationDialog } from "@/components/invitation-dialog";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, Sheet } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field, Input, Select } from "@/components/ui/input";
import { MultiSelect } from "@/components/ui/multi-select";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { FormAlert } from "@/components/auth-ui";

export default function UsersPage() {
  return (
    <RequirePerm roles={["company_owner", "company_admin"]} what="team management">
      <Team />
    </RequirePerm>
  );
}

type StatusAct = { u: StaffUser; status: "active" | "suspended" | "inactive" };

function Team() {
  const { me, isRole, fmt } = useAuth();
  const users = useStaffUsers();
  const [inviting, setInviting] = useState(false);
  const [editing, setEditing] = useState<StaffUser | null>(null);
  const [team, setTeam] = useState<StaffUser | null>(null);
  const [statusAct, setStatusAct] = useState<StatusAct | null>(null);
  const [invite, setInvite] = useState<{ invitation: Invitation; name: string } | null>(null);
  const owner = isRole("company_owner");
  const canManage = (u: StaffUser) => u._id !== me?.user._id && (owner ? u.role !== "company_owner" : ["supervisor", "accountant", "manager"].includes(u.role));

  const setStatus = useApiMutation((v: StatusAct) => api.patch(`/users/${v.u._id}/status`, { status: v.status }), {
    success: (_d, v) => (v.status === "active" ? `${v.u.name} activated` : v.status === "suspended" ? `${v.u.name} suspended and signed out` : `${v.u.name} deactivated`),
    invalidate: [["users"], ["employees"], ["zones"]],
    onSuccess: () => setStatusAct(null),
  });
  const resend = useApiMutation((u: StaffUser) => api.post<{ invitation: Invitation }>(`/users/${u._id}/invite`), {
    onSuccess: (r, u) => setInvite({ invitation: r.invitation, name: u.name }),
  });

  return (
    <>
      <PageHeader
        title="Team"
        description={owner ? "Administrators and supervisors who use this portal. Supervisors see only their own people and zones." : "Supervisors who use this portal. Only the owner can add administrators."}
        actions={
          <Button onClick={() => setInviting(true)}>
            <Plus /> Invite
          </Button>
        }
      />
      <Card>
        {users.isError ? (
          <ErrorState error={users.error} onRetry={() => users.refetch()} />
        ) : users.isLoading ? (
          <TableSkeleton />
        ) : !users.data?.length ? (
          <EmptyState icon={<Users />} title="No team members" />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Name</TH>
                <TH>Role</TH>
                <TH>Team</TH>
                <TH>Zones</TH>
                <TH>Status</TH>
                <TH>Last sign-in</TH>
                <TH className="w-px" />
              </tr>
            </THead>
            <TBody>
              {users.data.map((u) => (
                <TR key={u._id}>
                  <TD>
                    <span className="flex items-center gap-3">
                      <Avatar name={u.name} size={32} />
                      <span>
                        <span className="block font-medium text-ink">
                          {u.name} {u._id === me?.user._id && <span className="text-xs font-normal text-muted">(you)</span>}
                        </span>
                        <span className="block text-xs text-muted">{u.email}</span>
                      </span>
                    </span>
                  </TD>
                  <TD>
                    <Badge tone={u.role === "company_owner" ? "brand" : u.role === "company_admin" ? "info" : "neutral"}>{roleLabel[u.role]}</Badge>
                  </TD>
                  <TD>{u.role === "company_owner" ? "—" : `${u.directReports} employee${u.directReports === 1 ? "" : "s"}`}</TD>
                  <TD className="max-w-48 truncate text-muted">{u.zones.length ? u.zones.map((z) => z.name).join(", ") : "—"}</TD>
                  <TD>
                    <StatusBadge map={employmentStatus} value={u.status} dot />
                  </TD>
                  <TD className="whitespace-nowrap text-muted">{u.lastLoginAt ? fmt.ago(u.lastLoginAt) : "never"}</TD>
                  <TD>
                    {canManage(u) && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${u.name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onSelect={() => setEditing(u)}>
                            <Pencil /> Edit name / role
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => setTeam(u)}>
                            <UserCog /> Set team
                          </DropdownMenuItem>
                          {u.status === "invited" && (
                            <DropdownMenuItem onSelect={() => resend.mutate(u)}>
                              <MailPlus /> Resend invitation
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          {(u.status === "suspended" || u.status === "inactive") && (
                            <DropdownMenuItem onSelect={() => setStatusAct({ u, status: "active" })}>
                              <PlayCircle /> Activate
                            </DropdownMenuItem>
                          )}
                          {u.status === "active" && (
                            <DropdownMenuItem onSelect={() => setStatusAct({ u, status: "suspended" })}>
                              <CircleSlash /> Suspend
                            </DropdownMenuItem>
                          )}
                          {u.status !== "inactive" && (
                            <DropdownMenuItem danger onSelect={() => setStatusAct({ u, status: "inactive" })}>
                              <UserX /> Deactivate
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <InviteDialog open={inviting} onOpenChange={setInviting} onInvited={(invitation, name) => setInvite({ invitation, name })} />
      <EditDialog user={editing} onClose={() => setEditing(null)} />
      <TeamSheet user={team} onClose={() => setTeam(null)} />
      <ConfirmDialog
        open={!!statusAct}
        onOpenChange={(o) => !o && setStatusAct(null)}
        title={
          statusAct?.status === "active" ? `Activate ${statusAct.u.name}?` : statusAct?.status === "suspended" ? `Suspend ${statusAct?.u.name}?` : `Deactivate ${statusAct?.u.name}?`
        }
        description={
          statusAct?.status === "active"
            ? "They can sign in to the portal again."
            : statusAct?.status === "suspended"
              ? "They are signed out now and cannot sign in until activated again."
              : "They are signed out, removed as supervisor of their employees and zones, and no longer count towards your plan."
        }
        confirmLabel={statusAct?.status === "active" ? "Activate" : statusAct?.status === "suspended" ? "Suspend" : "Deactivate"}
        tone={statusAct?.status === "active" ? "primary" : "danger"}
        loading={setStatus.isPending}
        onConfirm={() => {
          if (statusAct) setStatus.mutate(statusAct);
        }}
      />
      <InvitationDialog open={!!invite} onOpenChange={(o) => !o && setInvite(null)} invitation={invite?.invitation ?? null} name={invite?.name ?? ""} kind="staff" />
    </>
  );
}

const inviteSchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(80),
  email: z.string().trim().email("Enter a valid e-mail"),
  phone: optionalPhone,
  role: z.enum(["company_admin", "supervisor", "accountant", "manager"]),
});
type InviteValues = z.infer<typeof inviteSchema>;

function InviteDialog({ open, onOpenChange, onInvited }: { open: boolean; onOpenChange: (o: boolean) => void; onInvited: (i: Invitation, name: string) => void }) {
  const { isRole } = useAuth();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<InviteValues>({ resolver: zodResolver(inviteSchema), defaultValues: { name: "", email: "", phone: "", role: "supervisor" } });
  useEffect(() => {
    if (open) {
      form.reset();
      setError(null);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const { errors, isSubmitting } = form.formState;
  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    try {
      const r = await api.post<{ invitation: Invitation }>("/users", { ...v, phone: v.phone ? v.phone.replace(/[\s-]/g, "") : undefined });
      qc.invalidateQueries({ queryKey: ["users"] });
      toast.success(`${v.name} invited`);
      onOpenChange(false);
      onInvited(r.invitation, v.name);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === "EMAIL_IN_USE") form.setError("email", { message: errorMessage(e) });
      else if (code === "PHONE_IN_USE") form.setError("phone", { message: errorMessage(e) });
      else if (!applyServerErrors(e, form.setError, ["name", "email", "phone", "role"])) setError(errorMessage(e));
    }
  });
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Invite to the portal"
      description="They get a link to set their own password."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="invite-form" loading={isSubmitting}>
            Send invitation
          </Button>
        </>
      }
    >
      <form id="invite-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {error && <FormAlert>{error}</FormAlert>}
        <Field label="Name" htmlFor="inv-name" required error={errors.name?.message}>
          <Input id="inv-name" autoFocus aria-invalid={!!errors.name} {...form.register("name")} />
        </Field>
        <Field label="E-mail" htmlFor="inv-email" required error={errors.email?.message}>
          <Input id="inv-email" type="email" aria-invalid={!!errors.email} {...form.register("email")} />
        </Field>
        <Field label="Mobile" htmlFor="inv-phone" error={errors.phone?.message}>
          <Input id="inv-phone" type="tel" {...form.register("phone")} />
        </Field>
        <Field label="Role" htmlFor="inv-role" error={errors.role?.message} hint="Permissions per role are set under Settings → Role permissions.">
          <Select id="inv-role" {...form.register("role")}>
            <option value="supervisor">Supervisor — sees only their team and zones</option>
            <option value="accountant">Accountant — invoices, payments and financial reports</option>
            <option value="manager">Manager — customers, quotations and work orders</option>
            {isRole("company_owner") && <option value="company_admin">Administrator — sees everyone</option>}
          </Select>
        </Field>
      </form>
    </Dialog>
  );
}

const editSchema = z.object({ name: z.string().trim().min(2, "Enter a name").max(80), phone: optionalPhone, role: z.enum(["company_admin", "supervisor", "accountant", "manager"]) });
type EditValues = z.infer<typeof editSchema>;

function EditDialog({ user, onClose }: { user: StaffUser | null; onClose: () => void }) {
  const { isRole } = useAuth();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<EditValues>({ resolver: zodResolver(editSchema) });
  useEffect(() => {
    if (user) {
      form.reset({ name: user.name, phone: user.phone ?? "", role: (["company_admin", "accountant", "manager"] as string[]).includes(user.role) ? (user.role as "company_admin") : "supervisor" });
      setError(null);
    }
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
  const { errors, isSubmitting } = form.formState;
  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    try {
      const body: Record<string, unknown> = { name: v.name };
      if (v.phone) body.phone = v.phone.replace(/[\s-]/g, "");
      if (isRole("company_owner")) body.role = v.role;
      await api.patch(`/users/${user!._id}`, body);
      qc.invalidateQueries({ queryKey: ["users"] });
      toast.success("Saved");
      onClose();
    } catch (e) {
      if (!applyServerErrors(e, form.setError, ["name", "phone", "role"])) setError(errorMessage(e));
    }
  });
  return (
    <Dialog
      open={!!user}
      onOpenChange={(o) => !o && onClose()}
      title={`Edit ${user?.name ?? ""}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="edit-user-form" loading={isSubmitting}>
            Save
          </Button>
        </>
      }
    >
      <form id="edit-user-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {error && <FormAlert>{error}</FormAlert>}
        <Field label="Name" htmlFor="eu-name" error={errors.name?.message}>
          <Input id="eu-name" {...form.register("name")} />
        </Field>
        <Field label="Mobile" htmlFor="eu-phone" error={errors.phone?.message}>
          <Input id="eu-phone" type="tel" {...form.register("phone")} />
        </Field>
        {isRole("company_owner") && (
          <Field label="Role" htmlFor="eu-role" error={errors.role?.message}>
            <Select id="eu-role" {...form.register("role")}>
              <option value="supervisor">Supervisor</option>
              <option value="accountant">Accountant</option>
              <option value="manager">Manager</option>
              <option value="company_admin">Administrator</option>
            </Select>
          </Field>
        )}
      </form>
    </Dialog>
  );
}

function TeamSheet({ user, onClose }: { user: StaffUser | null; onClose: () => void }) {
  const emps = useEmployeeOptions(!!user);
  const [value, setValue] = useState<string[]>([]);
  useEffect(() => {
    if (user && emps.data) setValue(emps.data.filter((e) => refId(e.supervisorUserId) === user._id).map((e) => e._id));
  }, [user, emps.data]);
  const save = useApiMutation(() => api.put(`/users/${user!._id}/team`, { employeeIds: value }), {
    success: "Team saved",
    invalidate: [["users"], ["employees"]],
    onSuccess: onClose,
  });
  return (
    <Sheet
      open={!!user}
      onOpenChange={(o) => !o && onClose()}
      title={`${user?.name ?? ""}'s team`}
      description="Employees who report to this person. An employee has one supervisor; choosing them here moves them from their current supervisor."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => save.mutate(undefined)} loading={save.isPending} disabled={emps.isLoading}>
            Save team
          </Button>
        </>
      }
    >
      <div className="p-5">
        {emps.isError ? (
          <ErrorState error={emps.error} onRetry={() => emps.refetch()} />
        ) : (
          <Field label="Employees" htmlFor="team-emps">
            <MultiSelect
              id="team-emps"
              value={value}
              onChange={setValue}
              disabled={emps.isLoading}
              placeholder="Nobody"
              emptyText="No employees yet."
              options={(emps.data ?? [])
                .filter((e) => e.status !== "inactive")
                .map((e) => {
                  const cur = e.supervisorUserId && typeof e.supervisorUserId === "object" ? e.supervisorUserId : null;
                  return { value: e._id, label: e.name, hint: cur && cur._id !== user?._id ? `now: ${cur.name}` : e.code };
                })}
            />
          </Field>
        )}
      </div>
    </Sheet>
  );
}
