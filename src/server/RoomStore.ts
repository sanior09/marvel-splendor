// ============================================================
//  RoomStore.ts — MongoDB Persistence for Active Game Rooms
//  Survives Render restarts/redeploys with automatic 6h TTL cleanup.
// ============================================================

import mongoose, { Schema, Model } from 'mongoose';

interface IActiveRoom {
  roomId: string;
  data: Record<string, any>;
  updatedAt: Date;
}

const ActiveRoomSchema = new Schema<IActiveRoom>(
  {
    roomId: { type: String, required: true, unique: true, index: true },
    data: { type: Schema.Types.Mixed, required: true },
    // Automatically expire abandoned persisted rooms after 6 hours
    updatedAt: { type: Date, default: Date.now, expires: 60 * 60 * 6 },
  },
  { versionKey: false },
);

const ActiveRoomModel: Model<IActiveRoom> =
  mongoose.models.ActiveRoom || mongoose.model<IActiveRoom>('ActiveRoom', ActiveRoomSchema);

const isDbReady = (): boolean => mongoose.connection.readyState === 1;

/** Persist an active playing room snapshot (non-blocking, safe on DB blips). */
export function saveActiveRoom(roomId: string, serializableRoom: Record<string, any>): void {
  if (!isDbReady()) return;
  ActiveRoomModel.findOneAndUpdate(
    { roomId },
    { roomId, data: serializableRoom, updatedAt: new Date() },
    { upsert: true },
  ).catch((err) => {
    console.warn(`[RoomStore] Failed to save room ${roomId}:`, err?.message ?? err);
  });
}

/** Remove a room snapshot when deleted or finished. */
export function deleteActiveRoom(roomId: string): void {
  if (!isDbReady()) return;
  ActiveRoomModel.deleteOne({ roomId }).catch((err) => {
    console.warn(`[RoomStore] Failed to delete room ${roomId}:`, err?.message ?? err);
  });
}

/** Load all active playing room snapshots on server boot. */
export async function loadActiveRooms(): Promise<Record<string, any>[]> {
  if (!isDbReady()) return [];
  try {
    const docs = await ActiveRoomModel.find({}).lean();
    return docs
      .map((doc) => doc.data)
      .filter((d): d is Record<string, any> => Boolean(d && d.roomId));
  } catch (err: any) {
    console.warn('[RoomStore] Failed to load active rooms:', err?.message ?? err);
    return [];
  }
}
