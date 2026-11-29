#!/usr/bin/env python3
"""Batch-generate the remaining 龙文鞭影 assets through the direct API."""
from __future__ import annotations

import argparse
import importlib.util
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("gen_image_direct", ROOT / "scripts" / "gen-image-direct.py")
direct = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(direct)

STYLE = {
    "DARK": "暖黑背景，明式线装古籍，宣纸纸本，深墨褐布面封面，竖长条米白空白题签，四眼线装棉线，书角磨圆，纸面细微旧痕，左上一束柔光只擦亮器物边缘，四周沉入暖黑，低对比，画面里只有这件器物",
    "VOID": "暖黑纸面，空无一物，纸纤维与帘纹在暗处隐约，左上一束柔光缓缓落下，四周渐深，细微纸尘，低对比，画面里只有这张纸",
    "PRINT": "明代木刻本版面，宣纸纸本，四周双边版框，竖排界行，墨线有刀刻缺口，纸面微凸，纸边毛口，低对比，空白版面",
    "BOOK": "明式线装古籍，宣纸纸本，深墨褐布面封面，竖长条米白空白题签，四眼线装棉线，书角磨圆，纸面细微旧痕，空白版面，低对比，左上柔侧光",
    "INK": "中国水墨写意，生宣纸本，墨分浓淡干湿，笔锋飞白，墨迹边缘自然晕开，背景大片宣纸留白，画面里只有主体",
    "FIGURE": "中国水墨人物剪影，生宣素纸底，主体以深墨块面写出，轮廓清晰完整，只见外轮廓不见五官，四周纯宣纸留白，画面里只有这一组主体",
    "SCENE": "明代室内，宣纸纸本，水墨白描淡赭，纸窗棂透入左上柔光，木案与书卷，空无一人，低对比，暖纸色，画面里只有空景与器物",
    "HAND": "中国水墨写实手部，生宣素纸底，手背以墨线勾出，淡赭石薄染，皮肤只有极淡血色，指节自然，指甲短而干净，画面其余部分为纯宣纸留白",
    "MODERN": "当代纪实影像，低饱和暖灰调，自然窗光从左上方来，浅景深，颗粒细腻，人物只见侧背轮廓不见五官，墙面与桌面素净，无品牌标识，画面里只有这一组人物与器物",
}
NEG_PAPER = "文字, 汉字, 书法, 题字, 落款, 印章, 朱文, 白文, 签名, 水印, 角标, 二维码, 屏幕文字, 图标, 现代印刷, 胶装, 条形码, 照片, 摄影, 写实皮肤, 3D渲染, CGI, 塑料感, 镜面高光, 彩色, 蓝色, 青色, 绿色, 紫色, 高饱和, 霓虹, 彩虹, 金箔, 鲜红, 大红, 正红, 品红, 灯笼, 龙纹, 祥云, 卡通, 动漫, 插画感, 强对比, 硬阴影, 过曝, 暗角, 画框, 相框, 花边, 卷轴装裱, 多余人物, 多余物件"
NEG_DARK = "文字, 汉字, 书法, 题字, 印章, 水印, 角标, 纯黑背景, 纯白高光, 冷光, 蓝光, 彩色, 高饱和, 塑料感, 镜面反射, 3D渲染, CGI, 照片, 过曝, 硬阴影, 第二光源, 轮廓光, 多余物件, 品牌logo, 屏幕内容"
NEG_MODERN = "文字, 屏幕文字, 图标, 水印, 角标, 二维码, 品牌logo, 3D渲染, CGI, 塑料感, 镜面高光, 过饱和, 蓝色, 青色, 绿色, 紫色, 霓虹, 美颜, 磨皮, 摆拍, 正脸, 大眼睛, 动漫, 插画感, 硬阴影, 过曝, 暗角, 画框, 多余人物, 多余物件"

JOBS = [
    ("G05", "PRINT", "明代刻本双页展开，宣纸纸本，左右两页四周双边版框与竖排界行，版心鱼尾，空白版面，纸色微旧，90°正俯，左上柔侧光，低对比，画面里只有摊开的书页", NEG_PAPER + ", 现代排版, 横排, 标点, 彩色套印, 网点, 完整正文, 插图, 桌面, 灰色背景, 装订线"),
    ("G06", "PRINT", "明代线装书快速翻页，多张宣纸书页叠成扇形，页边毛口，纸页残影，下方露出空白刻本版面，浅景深，均匀漫射光，暖纸色，画面里只有翻动的书页", NEG_PAPER + ", 现代书, 平装书, 胶装, 书签, 丝带, 3D翻页"),
    ("G07", "DARK", "暖黑背景，线装古籍封面题签大特写，竖长条米白空白题签占画面中部，题签边缘微翘，纸纤维与帘纹清晰，深墨褐布面退入浅景深，左上柔光擦亮纸面，微尘可见，低对比，画面里只有这张题签", NEG_DARK + ", 现代书, 平装书, 胶装, 金属包角, 彩色封面, 书签, 书名"),
    ("G08", "BOOK", "四本不同年代的线装书封面并排叠放，深墨褐、赭褐、旧黄、灰褐布面，竖长条米白空白题签，书角磨损程度不同，四眼线装，25°俯视，左上柔侧光，浅景深，画面里只有这些书", NEG_DARK + ", 相同封面, 现代书, 彩色封面, 书脊文字"),
    ("G09", "SCENE", "明代私塾内景，纸窗棂、木案、空场，左上窗光，暖纸色，低对比，画面里没有人物", NEG_PAPER + ", 现代桌椅, 眼镜, 电灯, 彩色窗纸, 现代书, 毛笔特写, 砚台, 笔架, 香炉, 茶具, 正脸, 多余人物"),
    ("G10", "MODERN", "现代小学教室，午后窗光，几名儿童坐姿诵读的暖灰剪影，只见轮廓与后脑不见五官，课桌整齐，墙面素净，低饱和暖灰色，浅景深，画面里只有儿童与课桌", NEG_MODERN + ", 正脸, 大眼睛, 摆拍, 校服logo, 电子屏, 彩色海报, 杂乱, 冷白光"),
    ("G11", "DARK", "暖黑背景，一只成年人右手握深色边框智能手机，手机屏幕正对镜头、不倾斜、边界清晰，屏幕熄灭为深灰，左上柔光擦亮手背边缘，浅景深，画面里只有手与手机", NEG_DARK + ", 六指, 四指, 长指甲, 美甲, 戒指, 手表, 手链, 手套, 双手, 手机logo, 屏幕内容, 反光"),
    ("G12", "BOOK", "宣纸纸本，一册明式线装古籍刚刚合拢，深墨褐布面封面，竖长条米白空白题签，四眼线装棉线，书角磨圆，纸面细微旧痕，90°正俯，左上柔侧光，浅景深，画面里只有这本书", NEG_DARK + ", 现代书, 平装书, 胶装, 金属包角, 彩色封面, 书签, 书名"),
    ("F01a", "INK", "中国水墨写意，生宣纸本，一匹骏马在画面下方刚刚起跑，前蹄将抬未抬，鬃尾飞白，右侧大片留白，左上柔侧光，画面里只有这匹马", NEG_PAPER + ", 马鞍, 缰绳, 骑手, 马具, 赛马, 卡通马, 多余腿"),
    ("F03", "FIGURE", "生宣素纸底，一排双髻学童跪坐持书诵读的深墨剪影，只见轮廓不见五官，浅景深，左上柔侧光，画面里只有这一排学童", NEG_PAPER + ", 正脸, 五官清晰, 现代服装, 眼镜, 动漫脸, 多余人物, 书包, 运动鞋"),
    ("F03b-open", "FIGURE", "明代学童侧脸剪影特写，双髻，张口诵读，只见深墨轮廓不见五官细节，背景纯宣纸留白，左上柔侧光，浅景深，画面里只有这个侧影", NEG_PAPER + ", 正脸, 五官清晰, 现代服装, 眼镜, 动漫脸, 多余人物, 书包, 运动鞋"),
    ("F03b-closed", "FIGURE", "明代学童侧脸剪影特写，双髻，闭口，只见深墨轮廓不见五官细节，背景纯宣纸留白，左上柔侧光，浅景深，画面里只有这个侧影", NEG_PAPER + ", 正脸, 五官清晰, 现代服装, 眼镜, 动漫脸, 多余人物, 书包, 运动鞋"),
    ("F04a", "FIGURE", "生宣素纸底，一名双髻学童向右奔跑的深墨剪影，左腿在前，右腿后蹬，身体前倾，衣摆向后扬起，只见轮廓不见五官，浅景深，左上柔侧光，画面里只有这个学童", NEG_PAPER + ", 正脸, 五官清晰, 现代服装, 眼镜, 动漫脸, 多余人物, 书包, 运动鞋"),
    ("F04b", "FIGURE", "生宣素纸底，一名双髻学童向右奔跑的深墨剪影，右腿在前，左腿后蹬，身体前倾，衣摆向后扬起，只见轮廓不见五官，浅景深，左上柔侧光，画面里只有这个学童", NEG_PAPER + ", 正脸, 五官清晰, 现代服装, 眼镜, 动漫脸, 多余人物, 书包, 运动鞋"),
    ("F04c", "FIGURE", "生宣素纸底，一名双髻学童向右奔跑的深墨剪影，双脚腾空，身体前倾，衣摆向后扬起，只见轮廓不见五官，浅景深，左上柔侧光，画面里只有这个学童", NEG_PAPER + ", 正脸, 五官清晰, 现代服装, 眼镜, 动漫脸, 多余人物, 书包, 运动鞋"),
    ("F05b", "HAND", "生宣素纸底，一只成年人右手掀起一页宣纸，纸页弯成弧，只入手与前臂，袖口素色棉麻，浅景深，左上柔侧光，画面其余部分为纯宣纸留白", NEG_PAPER + ", 六指, 四指, 畸形手, 长指甲, 美甲, 戒指, 手表, 手链, 手套, 双手, 多余手臂"),
]


def run(job):
    asset, style, shot, neg = job
    out = ROOT / "out" / "art-longwenbiamying" / f"{asset}-r1-01.png"
    if out.exists():
        return f"skip {asset} exists"
    prompt = STYLE[style] + "。" + shot
    profile, key, base = direct.load_profile()
    url = base + "/api/v1/services/aigc/multimodal-generation/generation"
    body = {
        "model": "wan2.7-image-pro",
        "input": {"messages": [{"role": "user", "content": [{"text": prompt}]}]},
        "parameters": {"size": "1920*1080" if asset.startswith("F") else "2048*1152", "n": 1, "watermark": False, "prompt_extend": False, "negative_prompt": neg},
    }
    last = None
    for attempt in range(1, 4):
        try:
            payload = direct.post_json(url, key, body, timeout=300)
            u = direct.image_url(payload)
            n = direct.download(u, str(out), timeout=300)
            return f"ok {asset} {n/1024:.0f}KB {payload.get('request_id','?')}"
        except Exception as e:  # noqa: BLE001
            last = e
            import time
            time.sleep(2 * attempt)
    return f"FAIL {asset}: {last}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--workers", type=int, default=3)
    a = ap.parse_args()
    with ThreadPoolExecutor(max_workers=a.workers) as ex:
        futs = {ex.submit(run, j): j[0] for j in JOBS}
        for f in as_completed(futs):
            print(f.result(), flush=True)


if __name__ == "__main__":
    main()
