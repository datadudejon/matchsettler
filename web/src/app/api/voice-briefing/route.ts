import { NextRequest, NextResponse } from "next/server";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { text, voiceId } = body as { text?: string; voiceId?: string };

    if (!text) {
      return NextResponse.json({ error: "text is required" }, { status: 400 });
    }

    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey || apiKey.includes("your_elevenlabs_key")) {
      return NextResponse.json(
        {
          fallback: true,
          message:
            "ELEVENLABS_API_KEY is not configured; using browser speech synthesis fallback.",
          text,
        },
        { status: 200 }
      );
    }

    const client = new ElevenLabsClient({ apiKey });
    const selectedVoice =
      voiceId || process.env.ELEVENLABS_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb";

    const audioStream = await client.textToSpeech.convert(selectedVoice, {
      text,
      modelId: "eleven_multilingual_v2",
      outputFormat: "mp3_44100_128",
    });

    return new NextResponse(audioStream as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("ElevenLabs voice-briefing error:", error);
    return NextResponse.json(
      { error: "Failed to generate voice briefing" },
      { status: 500 }
    );
  }
}
