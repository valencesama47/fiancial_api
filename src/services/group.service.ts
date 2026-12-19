import { randomBytes } from "node:crypto";
import { groups, users } from "../data.ts";
import { DomainError } from "../errors.ts";
import type { Group } from "../types/group.ts";

export function createGroup(name: string, userId: string): Group {
    const group: Group = {
        id: `grp_${randomBytes(12).toString("hex")}`,
        name,
        createdBy: userId,
        members: [userId],
        createdAt: new Date(),
    };

    groups.set(group.id, group);

    return group;
}

export function getUserGroups(userId: string): Group[] {
    return [...groups.values()].filter((group) => group.members.includes(userId));
}

export function getGroupById(id: string): Group | undefined {
    return groups.get(id);
}

export function isMember(groupId: string, userId: string): boolean {
    return groups.get(groupId)?.members.includes(userId) ?? false;
}

// Callers check that the requester is a member before calling.
export function addMember(groupId: string, newMemberId: string): Group {
    const group = groups.get(groupId);

    if (!group || !users.has(newMemberId)) {
        throw new DomainError("NOT_FOUND");
    }

    if (group.members.includes(newMemberId)) {
        throw new DomainError("ALREADY_MEMBER");
    }

    group.members.push(newMemberId);

    return group;
}
