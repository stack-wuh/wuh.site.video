#!/usr/bin/env python3
"""Direct DashScope image generation for the 龙文鞭影 asset gate.

Bypasses the local `bl` CLI, whose startup auto-update + undici proxy path
segfaults on this machine (exit 139). Reads the active profile from
~/.bailian/config.json and calls the synchronous multimodal endpoint.

Usage:
  python3 scripts/gen-image-direct.py \
    --prompt "..." --negative "..." --out out/art-longwenbiamying/G03-r2-01.png

Environment:
  BAILIAN_PROFILE  override config profile (default: active_config)
  BAILIAN_DEBUG=1  print response metadata
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request


def load_profile() -> tuple[str, str, str]:
    cfg_path = os.path.expanduser("~/.bailian/config.json")
    with open(cfg_path, "r", encoding="utf-8") as f:
        cfg = json.load(f)
    name = os.environ.get("BAILIAN_PROFILE") or cfg.get("active_config") or "token-plan"
    profile = cfg.get(name) or cfg
    key = profile.get("api_key")
    base = profile.get("base_url")
    if not key or not base:
        raise SystemExit(f"config profile {name!r} missing api_key/base_url: {cfg_path}")
    return name, key.rstrip("/"), base.rstrip("/")


def post_json(url: str, key: str, body: dict, timeout: int = 300) -> dict:
    data = json.dumps(body, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    # The local HTTP proxy breaks this endpoint; connect directly.
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with opener.open(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def image_url(payload: dict) -> str:
    for choice in (payload.get("output") or {}).get("choices") or []:
        content = (choice.get("message") or {}).get("content") or []
        for item in content:
            if isinstance(item, dict) and item.get("type") == "image" and item.get("image"):
                return item["image"]
            if isinstance(item, dict) and item.get("image"):
                return item["image"]
    raise SystemExit("response has no image URL:\n" + json.dumps(payload, ensure_ascii=False)[:2000])


def download(url: str, out_path: str, timeout: int = 300) -> int:
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    tmp = out_path + ".part"
    with opener.open(url, timeout=timeout) as r, open(tmp, "wb") as f:
        n = 0
        while True:
            chunk = r.read(1 << 20)
            if not chunk:
                break
            f.write(chunk)
            n += len(chunk)
    os.replace(tmp, out_path)
    return n


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--prompt", required=True)
    ap.add_argument("--negative", default="")
    ap.add_argument("--out", required=True)
    ap.add_argument("--model", default="wan2.7-image-pro")
    ap.add_argument("--size", default="2048*1152")
    ap.add_argument("--n", type=int, default=1)
    ap.add_argument("--timeout", type=int, default=300)
    args = ap.parse_args()

    profile, key, base = load_profile()
    url = base + "/api/v1/services/aigc/multimodal-generation/generation"
    body = {
        "model": args.model,
        "input": {
            "messages": [
                {"role": "user", "content": [{"text": args.prompt}]},
            ]
        },
        "parameters": {
            "size": args.size,
            "n": args.n,
            "watermark": False,
            "prompt_extend": False,
        },
    }
    if args.negative:
        body["parameters"]["negative_prompt"] = args.negative

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    last_err: Exception | None = None
    for attempt in range(1, 4):
        try:
            payload = post_json(url, key, body, timeout=args.timeout)
            u = image_url(payload)
            nbytes = download(u, args.out, timeout=args.timeout)
            req_id = payload.get("request_id", "?")
            print(f"saved {args.out} ({nbytes} bytes) request_id={req_id} profile={profile}")
            if os.environ.get("BAILIAN_DEBUG") == "1":
                print(json.dumps(payload, ensure_ascii=False)[:3000])
            return 0
        except urllib.error.HTTPError as e:
            text = e.read().decode("utf-8", "replace")
            print(f"attempt {attempt}: HTTP {e.code}: {text[:1200]}", file=sys.stderr)
            last_err = e
            if e.code < 500:
                break
        except Exception as e:  # noqa: BLE001 - report and retry transient failures
            print(f"attempt {attempt}: {type(e).__name__}: {e}", file=sys.stderr)
            last_err = e
        time.sleep(2 * attempt)
    print(f"failed: {last_err}", file=sys.stderr)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())