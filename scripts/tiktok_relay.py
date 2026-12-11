# Jalankan di Windows: pip install TikTokLive websockets
import asyncio
import json
import sys
import websockets
from TikTokLive import TikTokLiveClient
from TikTokLive.events import CommentEvent, GiftEvent, FollowEvent

USERNAME = sys.argv[1] if len(sys.argv) > 1 else "@username_tiktok_yang_sedang_live"
clients = set()


async def broadcast(payload: dict):
    if clients:
        msg = json.dumps(payload)
        await asyncio.gather(*(c.send(msg) for c in list(clients)), return_exceptions=True)


async def ws_handler(ws):
    clients.add(ws)
    try:
        await ws.wait_closed()
    finally:
        clients.discard(ws)


tt = TikTokLiveClient(unique_id=USERNAME)


@tt.on(CommentEvent)
async def on_comment(event: CommentEvent):
    await broadcast({
        "event": "comment",
        "user": event.user.nickname,
        "username": event.user.unique_id,
        "comment": event.comment,
    })


@tt.on(GiftEvent)
async def on_gift(event: GiftEvent):
    await broadcast({
        "event": "gift",
        "user": event.user.nickname,
        "username": event.user.unique_id,
        "giftName": event.gift.name,
        "repeatCount": event.repeat_count,
    })


@tt.on(FollowEvent)
async def on_follow(event: FollowEvent):
    await broadcast({
        "event": "follow",
        "user": event.user.nickname,
        "username": event.user.unique_id,
    })


async def main():
    print(f"Menjalankan TikTok Live Relay untuk {USERNAME} pada ws://0.0.0.0:8765 ...")
    async with websockets.serve(ws_handler, "0.0.0.0", 8765):
        await tt.start()


if __name__ == "__main__":
    asyncio.run(main())
