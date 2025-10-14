import connectDB from "@/lib/mongodb";
import Message from "@/models/Messages";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const body = await req.json();
    const { organizationId, userid, mess, username,msgtype } = body;

    if (!organizationId || !userid || !mess) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    await connectDB();
    const newMessage = await Message.create({
      organizationId,
      userid,
      message: mess,
      username,
      msgtype
    });

    return NextResponse.json(newMessage, { status: 201 });
  } catch (err) {
    console.error("❌ Save message error:", err);
    return NextResponse.json({ error: "Failed to save message" }, { status: 500 });
  }
}
