#!/usr/bin/env python3
"""Second-round fixes for the six assets that failed the quick gate."""
from __future__ import annotations
import importlib.util
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("gen_image_direct", ROOT / "scripts" / "gen-image-direct.py")
direct = importlib.util.module_from_spec(spec); assert spec.loader; spec.loader.exec_module(direct)

PRINT = "明代木刻本版面，宣纸纸本，四周双边版框，竖排界行，墨线有刀刻缺口，纸面微凸，纸边毛口，低对比，空白版面"
BOOK = "明式线装古籍，宣纸纸本，深墨褐布面封面，竖长条米白空白题签，四眼线装棉线，书角磨圆，纸面细微旧痕，空白版面，低对比，左上柔侧光"
FIG = "中国水墨人物剪影，生宣素纸底，主体以深墨块面写出，轮廓清晰完整，只见外轮廓不见五官，四周纯宣纸留白，画面里只有这一组主体"
HAND = "中国水墨白描手部，纯墨线勾勒，生宣纸本，全手不施肤色、无明暗、无照片质感，只有浓淡墨线与少量飞白，画面其余部分为纯宣纸留白"
NEG_PAPER = "文字, 汉字, 书法, 题字, 落款, 印章, 朱文, 白文, 签名, 水印, 角标, 二维码, 屏幕文字, 图标, 现代印刷, 胶装, 条形码, 照片, 摄影, 写实皮肤, 3D渲染, CGI, 塑料感, 镜面高光, 彩色, 蓝色, 青色, 绿色, 紫色, 高饱和, 霓虹, 彩虹, 金箔, 鲜红, 大红, 正红, 品红, 灯笼, 龙纹, 祥云, 卡通, 动漫, 插画感, 强对比, 硬阴影, 过曝, 暗角, 画框, 相框, 花边, 卷轴装裱, 多余人物, 多余物件"
NEG_DARK = "文字, 汉字, 书法, 题字, 印章, 水印, 角标, 纯黑背景, 纯白高光, 冷光, 蓝光, 彩色, 高饱和, 塑料感, 镜面反射, 3D渲染, CGI, 照片, 过曝, 硬阴影, 第二光源, 轮廓光, 多余物件, 品牌logo, 屏幕内容"
JOBS = [
    ("G05", PRINT + "。明代刻本双页摊开铺满画面，左右两页四周双边版框与竖排界行，版心鱼尾，空白版面，纸色微旧，纸页延伸到画面四边，90°正俯，均匀漫射光，低对比，画面里只有摊开的纸页", NEG_PAPER + ", 桌面, 灰色背景, 背景, 书脊, 阴影, 厚度, 边缘"),
    ("G06", "明代线装书书页在半空中翻飞，多张宣纸书页叠成扇形，页边毛口，纸页残影，背景纯宣纸留白，浅景深，均匀漫射光，暖纸色，画面里只有翻动的纸页", NEG_PAPER + ", 现代书, 平装书, 胶装, 书签, 丝带, 3D翻页, 桌面, 书脊, 完整的书, 文字"),
    ("G11", "暖黑背景，一只成年人右手握深色边框智能手机，手机屏幕正对镜头、不倾斜、边界清晰，屏幕熄灭为深灰，左上柔光擦亮手背边缘，浅景深，画面里只有手与手机，没有书、没有纸张、没有其他物体", NEG_DARK + ", 六指, 四指, 长指甲, 美甲, 戒指, 手表, 手链, 手套, 双手, 手机logo, 屏幕内容, 反光, 书, 书本, 纸张, 桌面"),
    ("G12", BOOK + "。一册合拢的线装书，90°正俯，封面铺满画面中央，竖长条米白空白题签，四眼线装，书角磨圆，纸面细微旧痕，均匀漫射光，低对比，没有灰色背景、没有投影，画面里只有这本书", NEG_DARK + ", 现代书, 平装书, 胶装, 金属包角, 彩色封面, 书签, 书名, 灰色背景, 投影, 桌面"),
    ("F03b-open", FIG + "。明代学童侧脸剪影特写，双髻，张口诵读，纯深墨轮廓，没有眼睛、鼻子、嘴巴的细节，背景纯宣纸留白，左上柔侧光，浅景深，画面里只有这个侧影", NEG_PAPER + ", 正脸, 五官, 眼睛, 鼻子, 嘴巴, 脸, 写实, 细节, 现代服装, 眼镜, 动漫脸, 多余人物"),
    ("F05b", HAND + "。一只成年人右手掀起一页宣纸，纸页弯成弧，只入手与前臂，袖口素色棉麻，浅景深，左上柔侧光，画面其余部分为纯宣纸留白", NEG_PAPER + ", 六指, 四指, 畸形手, 长指甲, 美甲, 戒指, 手表, 手链, 手套, 双手, 多余手臂, 照片, 摄影, 真实皮肤, 肤色, 血管"),
]

def run(job):
    asset, prompt, neg = job
    out = ROOT / "out" / "art-longwenbiamying" / f"{asset}-r2-01.png"
    profile, key, base = direct.load_profile()
    url = base + "/api/v1/services/aigc/multimodal-generation/generation"
    body = {"model":"wan2.7-image-pro","input":{"messages":[{"role":"user","content":[{"text":prompt}]}]},"parameters":{"size":"1920*1080" if asset.startswith("F") else "2048*1152","n":1,"watermark":False,"prompt_extend":False,"negative_prompt":neg}}
    last=None
    for attempt in range(1,4):
        try:
            payload=direct.post_json(url,key,body,timeout=300); u=direct.image_url(payload); n=direct.download(u,str(out),timeout=300)
            return f"ok {asset} {n/1024:.0f}KB {payload.get('request_id','?')}"
        except Exception as e:
            last=e; import time; time.sleep(2*attempt)
    return f"FAIL {asset}: {last}"

with ThreadPoolExecutor(max_workers=3) as ex:
    futs=[ex.submit(run,j) for j in JOBS]
    for f in as_completed(futs): print(f.result(), flush=True)
