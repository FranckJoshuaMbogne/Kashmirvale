import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth, type AppRole } from "@/lib/auth";
import { Panel } from "./ui";

type UserRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
};

export function UsersPanel() {
  const { isSuperAdmin, user } = useAuth();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<Record<string, AppRole>>({});
  const [search, setSearch] = useState("");

  async function load() {
    const [{ data: profiles }, { data: ur }] = await Promise.all([
      supabase
        .from("profiles")
        .select("id,full_name,email,phone,created_at")
        .order("created_at", { ascending: false }),
      supabase.from("user_roles").select("user_id,role"),
    ]);
    setUsers((profiles ?? []) as UserRow[]);
    const rank: Record<AppRole, number> = { user: 0, admin: 1, super_admin: 2 };
    const map: Record<string, AppRole> = {};
    (ur ?? []).forEach((r) => {
      const role = r.role as AppRole;
      if (!map[r.user_id] || rank[role] > rank[map[r.user_id]]) map[r.user_id] = role;
    });
    setRoles(map);
  }
  useEffect(() => {
    load();
  }, []);

  async function setRole(userId: string, role: AppRole) {
    if (
      userId === user?.id &&
      role !== "super_admin" &&
      !confirm("You are about to remove your own super admin access. Continue?")
    )
      return;
    // Insert the new role first so a failure never leaves the user without a role.
    const ins = await supabase.from("user_roles").insert({ user_id: userId, role } as never);
    if (ins.error && !ins.error.message.includes("duplicate"))
      return toast.error(ins.error.message);
    const del = await supabase.from("user_roles").delete().eq("user_id", userId).neq("role", role);
    if (del.error)
      toast.error(
        del.error.message.includes("last super admin")
          ? "You can't remove the last super admin."
          : del.error.message,
      );
    else toast.success("Role updated");
    load();
  }

  const visible = useMemo(() => {
    const s = search.trim().toLowerCase();
    return s
      ? users.filter((u) => `${u.full_name} ${u.email} ${u.phone}`.toLowerCase().includes(s))
      : users;
  }, [users, search]);

  return (
    <Panel
      title="Users & roles"
      description="Admins manage orders, content and enquiries. Super admins also manage payments, API keys, features and roles."
      actions={
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, phone"
          className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm"
        />
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="py-2">Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Joined</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visible.map((u) => (
              <tr key={u.id}>
                <td className="py-2 font-medium">{u.full_name ?? "—"}</td>
                <td className="text-muted-foreground">{u.email}</td>
                <td className="text-muted-foreground">{u.phone || "—"}</td>
                <td className="text-muted-foreground">
                  {new Date(u.created_at).toLocaleDateString("en-IN")}
                </td>
                <td>
                  {isSuperAdmin ? (
                    <select
                      value={roles[u.id] ?? "user"}
                      onChange={(e) => setRole(u.id, e.target.value as AppRole)}
                      className="rounded-lg border border-input bg-background px-2 py-1 text-xs"
                    >
                      <option value="user">user</option>
                      <option value="admin">admin</option>
                      <option value="super_admin">super_admin</option>
                    </select>
                  ) : (
                    <span className="text-xs">{roles[u.id] ?? "user"}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
