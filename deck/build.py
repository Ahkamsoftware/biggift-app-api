"""Builds biggift-profile.html: the BIGGIFT company profile as one pure HTML file.

Edit the copy in this file, then run:  python3 build.py
Images come from assets/ and are embedded, so the output needs no other files.
"""
import base64
import functools
import mimetypes
import pathlib

ROOT = pathlib.Path(__file__).parent
ASSETS = ROOT / "assets"


@functools.lru_cache(maxsize=None)
def uri(name):
    path = ASSETS / name
    mime = "image/svg+xml" if path.suffix == ".svg" else mimetypes.guess_type(name)[0] or "image/webp"
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode()}"


def img(name, style="", cls="", alt=""):
    return f'<img src="{uri(name)}" alt="{alt}" class="{cls}" style="{style}">'


def box(x, y, w=None, h=None, inner="", cls="", style=""):
    size = (f"width:{w}mm;" if w else "") + (f"height:{h}mm;" if h else "")
    return f'<div class="abs {cls}" style="left:{x}mm;top:{y}mm;{size}{style}">{inner}</div>'


def head(kicker, title, x=18, y=18, w=130, intro=""):
    text = f'<p class="intro">{intro}</p>' if intro else ""
    return box(x, y, w, inner=f'<div class="kicker">{kicker}</div><h2>{title}</h2>{text}')


def stats(rows, x, y, w):
    cells = "".join(f"<div><b>{n}</b><span>{label}</span></div>" for n, label in rows)
    return box(x, y, w, inner=cells, cls="stats", style=f"grid-template-columns:repeat({len(rows)},1fr)")


PAGES = []


def page(body, folio=True, cls=""):
    n = len(PAGES) + 1
    foot = f'<div class="folio"><span>www.biggift.in</span><b>{n:02d}</b></div>' if folio else ""
    PAGES.append(f'<section class="page {cls}">{body}{foot}</section>')


def mosaic(tiles, cols, rows, x=108, y=0, w=189, h=196):
    """tiles: (image, caption, column span, row span[, 'contain'])"""
    cells = ""
    for name, caption, cs, rs, *fit in tiles:
        cells += (f'<figure class="tile {fit[0] if fit else ""}" style="grid-column:span {cs};grid-row:span {rs}">'
                  f'<div>{img(name, alt=caption)}</div><figcaption>{caption}</figcaption></figure>')
    return box(x, y, w, h, cells, "mosaic",
               f"grid-template-columns:repeat({cols},1fr);grid-template-rows:repeat({rows},1fr)")


def category(number, title, intro, items, branding, tiles, cols, rows):
    li = "".join(f"<li><i>{i:02d}</i>{t}</li>" for i, t in enumerate(items, 1))
    page(box(18, 18, 80, inner=f'<div class="kicker">Our range · {number}</div><h2>{title}</h2>'
             f'<p class="intro">{intro}</p><ul class="items">{li}</ul><p class="small">Branding: {branding}</p>')
         + mosaic(tiles, cols, rows, y=8, w=181, h=188, x=108))


# 01 Cover ---------------------------------------------------------------
page(box(146, 0, 151, 210, img("stock-travelbag.jpg", "object-position:45% 50%", "fill"))
     + img("big_gift_tm.svg", "left:18mm;top:17mm;width:38mm", "abs", "BIGGIFT")
     + box(18, 76, 120, inner='<div class="kicker">Company profile · 2027</div><h1>Giving<br>is an <em>art.</em></h1>'
           '<p class="intro" style="width:100mm">Corporate gifting, curated, branded and delivered from Bengaluru since 2004.</p>')
     + box(18, 186, 125, inner='Think Gift. Think Big. <em>Think BIGGIFT.</em>', cls="tagline"), folio=False)

# 02 Contents ------------------------------------------------------------
sections = [("Who we are", [("A word from our founder", 3), ("About BIGGIFT", 4), ("BIGGIFT in numbers", 5),
                            ("Why gifting matters", 6), ("Why BIGGIFT", 7)]),
            ("Our story", [("How it began", 8), ("Our journey", 9), ("Vision and mission", 10),
                           ("Core values", 11), ("What our logo means", 12)]),
            ("What we do", [("Product range", 13), ("Gifting by occasion", 20), ("Branding techniques", 21),
                            ("How we work", 22), ("A sample plan", 23), ("Our sister brands", 24), ("Online platform", 25)]),
            ("Trust", [("Our clients", 26), ("In their words", 27), ("Quality and environment", 29), ("Contact us", 30)])]
cols = "".join(f'<div><h3>{name}</h3><ul>' + "".join(f"<li><span>{t}</span><b>{n:02d}</b></li>" for t, n in rows) + "</ul></div>"
               for name, rows in sections)
page(head("Inside", "What's <em>in the box.</em>") + box(18, 62, 261, inner=cols, cls="toc"))

# 03 Founder -------------------------------------------------------------
page(box(0, 0, 138, 210, img("founder-raj.jpg", "object-position:42% 50%", "fill", "Raj Agarwal"))
     + box(156, 30, 123, inner='<div class="kicker">A word from our founder</div>'
           '<blockquote>“Business has never been only about making money. It is about bringing people together, '
           'creating employment, creating opportunities and helping people grow.”</blockquote>'
           '<p class="sign"><b>Raj Agarwal</b><br>Founder &amp; CEO, BIGGIFT</p>'
           '<p style="margin-top:12mm">Raj moved from Kolkata to Bangalore in 2003–04 with Dinesh, co-founder and partner in life. '
           'What started as a weekend table of stationery grew, one kept promise at a time, into BIGGIFT.</p>'), cls="folio-right")

# 04 About ---------------------------------------------------------------
page(head("About BIGGIFT", "It began with<br>a <em>small table.</em>", w=122)
     + box(18, 68, 122, inner='<p>BIGGIFT is a corporate gifting company in Bengaluru and a brand of Multi Marketing. '
           'We began in 2004 in a rented garage and took the BIGGIFT name in 2007.</p>'
           '<p>Today we help 500+ organisations, from startups to Fortune 500 companies, turn gifts into relationships. '
           'We understand the purpose, suggest the product, brand it, pack it and deliver it.</p>'
           '<p>We also suggest integrated corporate collections and special packaging that reinforce your brand.</p>')
     + box(151, 20, 128, inner=img("first-table-raj-stall.webp", "width:128mm;height:96mm;object-fit:cover")
           + '<div class="cap">From our early stall days: a table of stationery and a belief in people.</div>')
     + stats([("2004", "where it started"), ("Bengaluru", "home base"), ("20+", "cities served"), ("₹5–50,000", "gift range")], 18, 162, 261))

# 05 Numbers -------------------------------------------------------------
numbers = [("22+", "years of gifting"), ("500+", "organisations served"), ("50K+", "products delivered"),
           ("98%", "customer satisfaction"), ("99.8%", "on-time delivery"), ("4.9/5", "customer rating"),
           ("20+", "cities served"), ("50%", "reduction in our carbon footprint")]
grid = "".join(f"<div><b>{n}</b><span>{t}</span></div>" for n, t in numbers)
page(head("BIGGIFT in numbers", "Two decades of<br><em>kept promises.</em>")
     + box(18, 70, 261, inner=grid, cls="numbers")
     + box(18, 176, 180, inner="<b>ISO 9001:2015 Certified</b> · Quality management", cls="badge"))

# 06 Why gifting matters -------------------------------------------------
reasons = [("Promote your brand", "Corporate gifting is not just about products. It is about promoting your corporate brand."),
           ("Improve recall", "Innovative ideas keep your brand in your clients' minds long after the occasion."),
           ("Leave an impression", "A thoughtful gift creates a unique impression that a mailer cannot."),
           ("Build awareness", "Useful gifts carry your name into offices, homes and journeys."),
           ("Stay relevant", "The right gift connects your brand to people in a way that matters to them."),
           ("Show appreciation", "It is a simple way to show some love to your clients and employees.")]
cells = "".join(f"<div><i>{i:02d}</i><h3>{t}</h3><p>{d}</p></div>" for i, (t, d) in enumerate(reasons, 1))
page(head("Why it matters", "A gift is your brand,<br><em>held in someone's hand.</em>", w=200)
     + box(18, 76, 261, inner=cells, cls="cards three"))

# 07 Why BIGGIFT ---------------------------------------------------------
why = [("Options unlimited", "From ₹5 to ₹50,000, so every budget and every occasion has a good answer."),
       ("Ideas, not just items", "Unique corporate gifting ideas that portray your brand's personality."),
       ("One partner, end to end", "Product, branding, vendors, quality, packaging and delivery handled for you."),
       ("On time, to standard", "99.8% on-time delivery, with checks before anything leaves us.")]
cells = "".join(f"<div><h3>{t}</h3><p>{d}</p></div>" for t, d in why)
page(box(0, 0, 118, 210, img("stock-giftboxes.jpg", "", "fill"))
     + head("Why BIGGIFT", "You name it.<br><em>We brand it.</em>", x=136, w=143)
     + box(136, 72, 143, inner=cells, cls="rows")
     + box(136, 180, 143, inner="Pins to pens to planes.", cls="tagline"), cls="folio-right")

# 08 How it began --------------------------------------------------------
shots = [("garage-house.webp", "The garage, our first office"), ("new-name-biggift-stall.webp", "Under our new name, BIGGIFT"), ("visibility-expo-crowd.webp", "A full stall at the expo")]
figs = "".join(f"<figure>{img(n, alt=c)}<figcaption>{c}</figcaption></figure>" for n, c in shots)
page(head("Our story", "What is seen,<br><em>gets chosen.</em>", w=100)
     + box(128, 20, 151, inner='<p>We did not know the city, the language or the market. Exhibition halls were out of reach, so we took small weekend tables at Safina Plaza.</p>'
           '<p>One day a bank manager asked, “Can you put our logo on these products?” We had never done branding. We said yes.</p>'
           '<p>200 pen stands and 1,000 L folders were delivered in about four days. That order set our direction.</p>')
     + box(18, 92, 261, inner=figs, cls="strip"))

# 09 Journey -------------------------------------------------------------
steps = [("2003–04", "A new city", "Raj and Dinesh move from Kolkata to Bangalore."),
         ("Early 2000s", "First order", "A weekend table leads to our first branded order."),
         ("4 April 2004", "Multi Marketing", "Operations begin in a rented garage."),
         ("2005–06", "Being seen", "A Justdial barter and a busy exhibition stall."),
         ("2007", "BIGGIFT", "“Gift” for what we do, “Big” for how we think."),
         ("2010–15", "Technology", "Investment in operations and customer experience."),
         ("2020–22", "Reinvention", "New ways to serve clients through the pandemic."),
         ("2023–24", "Sustainability", "A range of eco-friendly gifts."),
         ("2025 on", "Soulgreenie", "A dedicated brand for sustainable gifting.")]
line = "".join(f'<div class="{"up" if i % 2 == 0 else "down"}"><span><b>{y}</b><h3>{t}</h3><p>{d}</p></span></div>'
               for i, (y, t, d) in enumerate(steps))
page(head("Our journey", "One opportunity<br><em>opened the next.</em>") + box(14, 66, 269, 126, line, "timeline"))

# 10 Vision and mission --------------------------------------------------
page(box(0, 0, 148.5, 210, '<div class="kicker">Our vision</div><p>To become the global leader in corporate gifting solutions, enabling businesses worldwide to build stronger relationships and create lasting impressions through thoughtfully curated, high-quality branded merchandise.</p>', "half light")
     + box(148.5, 0, 148.5, 210, '<div class="kicker">Our mission</div><p>To simplify corporate gifting by providing exceptional products, seamless customization, and outstanding service that helps our clients strengthen their business relationships and enhance their brand presence in the marketplace.</p>', "half red"))

# 11 Core values ---------------------------------------------------------
values = [("Customer First", "Every decision we make puts our customers and their success at the center of everything we do."),
          ("Quality Excellence", "We maintain the highest standards in product quality and service delivery, exceeding expectations every time."),
          ("Partnership", "We build long-term relationships based on trust, transparency, and mutual growth with our clients."),
          ("Innovation", "Continuously evolving to meet changing market needs with creative solutions and cutting-edge technology."),
          ("Integrity", "Operating with honesty, transparency, and ethical business practices in all our interactions."),
          ("Growth Mindset", "Embracing challenges and continuously learning to drive success for our clients and ourselves.")]
cells = "".join(f"<div><i>{i:02d}</i><h3>{t}</h3><p>{d}</p></div>" for i, (t, d) in enumerate(values, 1))
page(head("Core values", "What we <em>stand by.</em>") + box(18, 62, 261, inner=cells, cls="cards three"))

# 12 Logo ----------------------------------------------------------------
colours = [("#DA251C", "Red", "Passion and energy: the enthusiasm we put into every gift and the lively relationships we help build."),
           ("#8a8a90", "Grey", "Reliability and stability: gifts that stand the test of time and leave a lasting impression."),
           ("#1d1d20", "Black", "Sophistication and authority: the premium quality and elegance of our corporate gifts.")]
cells = "".join(f'<div><i style="background:{c}"></i><h3>{n}</h3><p>{d}</p></div>' for c, n, d in colours)
page(box(18, 34, 96, inner=img("big_gift_tm.svg", "width:92mm", alt="BIGGIFT logo") + '<div class="strapline">Options Unlimited….</div>')
     + head("What our logo means", "A gift, tied<br><em>and ready.</em>", x=136, w=143,
            intro="Our name carries the generosity and excellence we bring to corporate gifting. Big comes from Raj's father: “Even if you feel small, never count yourself small. Always think big.”")
     + box(136, 100, 143, inner=cells, cls="swatches"))

# 13 Range overview ------------------------------------------------------
ranges = [("briefcase1.jpg", "Bags and Leather", 14), ("polo1.jpg", "Apparel", 15), ("stock-headphones.jpg", "Gadgets and Office", 16),
          ("old/festivehamper.jpg", "Hampers and Home", 17), ("stock-trophies.jpg", "Souvenirs and Clocks", 18), ("old/ecotote.jpg", "Promotional and Sustainable", 19)]
cells = "".join(f"<figure>{img(n, alt=t)}<figcaption><span>{t}</span><b>{p}</b></figcaption></figure>" for n, t, p in ranges)
page(head("Product range", "Options <em>unlimited.</em>") + box(18, 58, 261, inner=cells, cls="range"))

# 14–19 Categories -------------------------------------------------------
category("01", "Bags &amp;<br><em>Leather</em>", "Gifts that travel to work every day and carry your brand with them.",
         ["Laptop bags and briefcases", "Backpacks", "Travel and duffel bags", "Trolley luggage", "Folios and wallets"],
         "screen print · embroidery · laser engraving",
         [("briefcase1.jpg", "Briefcases", 1, 1), ("stock-luggage.jpg", "Travel bags", 1, 1),
          ("stock-rucksack.jpg", "Backpacks", 1, 1), ("stock-briefcase.jpg", "Leather satchels", 1, 1)], 2, 2)

category("02", "<em>Apparel</em>", "What your team wears says who they belong to.",
         ["Polo and round-neck T-shirts", "Shirts and trousers", "Jackets and blazers", "Uniforms", "Caps and ties"],
         "embroidery · screen print · fusing",
         [("polo1.jpg", "Polo T-shirts", 1, 2), ("jacket1.jpg", "Jackets", 1, 2), ("uniform1.jpg", "Uniforms", 1, 2),
          ("shirt1.jpg", "Shirts", 1, 1), ("blazer1.jpg", "Blazers", 1, 1), ("old/tie.jpg", "Tie sets", 1, 1)], 3, 3)

category("03", "Gadgets &amp;<br><em>Office</em>", "Useful every working day, so your brand stays in view.",
         ["Audio and wearables", "Power banks and drives", "Desk organisers", "Notebooks and pens", "Card holders"],
         "UV print · laser engraving · screen print",
         [("stock-headphones.jpg", "Headphones", 2, 2), ("stock-smartwatch.jpg", "Smart devices", 2, 1),
          ("stock-earbuds.jpg", "Earbuds", 1, 1), ("old/powerbank.jpg", "Power banks", 1, 1, "contain"),
          ("notebook1.jpg", "Notebooks", 1, 1), ("pen-set1.jpg", "Pen sets", 1, 1),
          ("old/penclock.jpg", "Desk organisers", 1, 1, "contain"), ("old/cardholders.jpg", "Card holders", 1, 1)], 4, 3)

category("04", "Hampers &amp;<br><em>Home</em>", "Festive boxes and things that find a place at home.",
         ["Festive and Diwali hampers", "Onboarding and corporate kits", "Sustainable hampers", "Lighting and clocks", "Kitchen and daily use"],
         "custom sleeves · message cards · special packaging",
         [("stock-hamper.jpg", "Festive gifting", 2, 2), ("old/kithamper.jpg", "Corporate kits", 1, 2),
          ("old/festivehamper.jpg", "Diwali hampers", 1, 1), ("old/brasshamper.jpg", "Traditional hampers", 1, 1),
          ("old/lamps.jpg", "Lighting", 1, 1), ("old/containers.jpg", "Kitchen sets", 1, 1), ("old/umbrella.jpg", "Umbrellas", 1, 1, "contain"),
          ("old/wallclock.jpg", "Wall clocks", 1, 1, "contain")], 4, 3)

category("05", "Souvenirs &amp;<br><em>Clocks</em>", "Mark an achievement, an anniversary or a long relationship.",
         ["Trophies and medals", "Mementos and calendars", "Desk and wall clocks", "Watches", "Cufflinks and keepsakes"],
         "laser engraving · UV print",
         [("stock-trophies.jpg", "Trophies", 2, 2), ("old/medal.jpg", "Medals", 1, 1), ("old/goldcup.jpg", "Awards", 1, 1, "contain"),
          ("old/calendar.jpg", "Calendars", 1, 1), ("old/dolls.jpg", "Keepsakes", 1, 1, "contain"),
          ("old/trophyclock.jpg", "Pendulum clocks", 1, 1, "contain"), ("old/deskclock.jpg", "Desk clocks", 1, 1, "contain"),
          ("old/watch.jpg", "Watches", 1, 1, "contain"), ("old/cufflinks.jpg", "Cufflinks", 1, 1)], 4, 3)

category("06", '<span style="font-size:27pt">Promotional &amp;</span><br><em>Sustainable</em>', "Reach many people, and tread lightly while doing it.",
         ["Bottles, coasters and keychains", "Jute and cotton bags", "Seed paper pens", "Bamboo and wheat-fibre goods", "Reusable cups"],
         "screen print · sticker · sublimation",
         [("old/ecotote.jpg", "Cotton totes", 2, 2), ("old/ecocups.jpg", "Eco tumblers", 2, 1),
          ("old/ecomugs.jpg", "Reusable mugs", 1, 1), ("old/ecobrush.jpg", "Travel kits", 1, 1),
          ("old/seedpens.jpg", "Seed pens", 1, 1), ("old/ecobooks.jpg", "Bamboo notebooks", 1, 1, "contain"),
          ("bottle1.jpg", "Bottles", 1, 1), ("old/keychain.jpg", "Keychains", 1, 1)], 4, 3)

# 20 Occasions -----------------------------------------------------------
occasions = [("Joining and onboarding", "Welcome kits, notebooks, bottles, T-shirts", "₹500 – 2,500"),
             ("Diwali and festive season", "Hampers, sweets and dry fruit boxes, décor", "₹300 – 5,000"),
             ("Rewards and recognition", "Trophies, watches, gadgets, gift sets", "₹500 – 10,000"),
             ("Work anniversaries and milestones", "Mementos, clocks, leather goods", "₹500 – 5,000"),
             ("Clients and leadership", "Premium leather, electronics, curated boxes", "₹1,500 – 50,000"),
             ("Events and conferences", "Pens, badges, keychains, totes, caps", "₹5 – 500")]
rows = "".join(f"<tr><th>{a}</th><td>{b}</td><td>{c}</td></tr>" for a, b, c in occasions)
page(head("Gifting by occasion", "Start with the moment,<br><em>then the budget.</em>", w=200)
     + box(18, 70, 261, inner=f"<table><thead><tr><th>Occasion</th><td>Popular choices</td><td>Typical budget per gift</td></tr></thead><tbody>{rows}</tbody></table>")
     + box(18, 182, 180, inner="Indicative bands. We shape the selection to your budget and quantity.", cls="small"))

# 21 Branding techniques -------------------------------------------------
methods = [("m-screen", "Screen printing"), ("m-uv", "UV printing"), ("m-laser", "Laser engraving"), ("m-sublimation", "Sublimation"),
           ("m-sticker", "Sticker printing"), ("m-fusing", "Fusing"), ("m-shrink", "Shrink wrapping")]
figs = "".join(f"<figure>{img(f'old/{n}.jpg', alt=t)}<figcaption>{t}</figcaption></figure>" for n, t in methods)
figs += '<div class="note"><b>Embroidery</b><span>Stitched logos for apparel, caps and bags.</span></div>'
page(head("Branding techniques", "The right finish<br><em>for every surface.</em>") + box(18, 66, 261, inner=figs, cls="methods"))

# 22 How we work ---------------------------------------------------------
flow = [("Client brief", "Purpose, audience, quantity, budget and date."), ("Product selection", "Ideas and options that fit the brief."),
        ("Sample approval", "You see and approve before we produce."), ("Branding", "Your logo, in the right technique."),
        ("Vendor coordination", "One partner manages every supplier."), ("Quality inspection", "Goods are checked and defects rectified."),
        ("Packaging", "Presentation that reinforces your brand."), ("Delivery", "Dispatched to your office or locations.")]
cells = "".join(f"<div><i>{i:02d}</i><h3>{t}</h3><p>{d}</p></div>" for i, (t, d) in enumerate(flow, 1))
page(head("How we work", "A gift is the result.<br><em>The process is the work.</em>", w=210)
     + box(18, 74, 261, inner=cells, cls="cards four")
     + box(18, 176, 261, inner="“We don't work according to how the vendor wants. We work according to what the client needs.” — Raj", cls="tagline"))

# 23 Sample plan ---------------------------------------------------------
phases = [("Selection and branding", "Days 1–7", 1, 7), ("Manufacturing and supply", "Days 8–20", 8, 13),
          ("Quality check, packing, delivery", "Days 21–23", 21, 3), ("Buffer", "Days 24–28", 24, 5)]
bars = "".join(f'<div class="row"><span>{t}<small>{d}</small></span><div><i class="{"buf" if t == "Buffer" else ""}" '
               f'style="left:{(s - 1) / 28 * 100}%;width:{n / 28 * 100}%"></i></div></div>' for t, d, s, n in phases)
page(head("A sample plan", "500 gifts,<br><em>ready in time.</em>", w=130,
          intro="An example: an order placed on 1 January for delivery by 28 January, at ₹500 a gift.")
     + box(18, 92, 261, inner=bars, cls="gantt")
     + box(18, 176, 230, inner="Timelines vary with product, quantity and branding. Sharing your brief early protects the buffer.", cls="small"))

# 24 Sister brands -------------------------------------------------------
page(box(0, 0, 148.5, 210, img("logos/soulgreenie-light.svg", "height:42mm", alt="Soulgreenie")
         + '<div class="kicker">Sustainable gifting</div><p>Eco-friendly, handmade and natural materials, including cork. From reusable bags to plant-based solutions, practical and stylish alternatives with a lighter footprint.</p>', "brand green")
     + box(148.5, 0, 148.5, 210, img("logos/littlebig.svg", "height:42mm", alt="Little Big")
           + '<div class="kicker">Joining kits and employee gifting</div><p>Premium joining kits, welcome kits and recognition hampers that make an employee’s first day, and every milestone after it, feel personal.</p>', "brand dark"))

# 25 Online platform -----------------------------------------------------
features = [("Branded company stores", "Your own store with a curated, approved range."),
            ("Employee vouchers", "Allocate value and let each person choose their own gift."),
            ("Customise online", "Preview your logo on the product."),
            ("Themed kits", "Ready collections for occasions, to adapt as you like."),
            ("Orders in one place", "Admins and employees can follow their orders.")]
cells = "".join(f"<div><h3>{t}</h3><p>{d}</p></div>" for t, d in features)
page(head("Online platform", "Gifting that<br><em>runs itself.</em>", w=130)
     + box(18, 68, 126, inner=cells, cls="rows")
     + mosaic([("welcome-kit-main.jpg", "Welcome kits", 2, 2), ("welcome-kit-thumb1.jpg", "Folio and pen", 1, 1),
               ("welcome-kit-thumb2.jpg", "Drinkware", 1, 1)], 2, 3, x=158, y=8, w=131, h=188))

# 26 Clients -------------------------------------------------------------
clients = ["oracle", "cgi", "tesco", "ring_central", "coca_cola", "bridgestone", "microchip", "logix_health", "health_edge",
           "syniti", "proxelera", "ascendion", "swimlane", "azuga", "mapei", "snitch"]
cells = "".join(f'<div>{img(f"logos/{c}.png", alt=c.replace("_", " "))}</div>' for c in clients)
page(head("Our clients", "In good <em>company.</em>", w=200, intro="500+ organisations, from startups to Fortune 500 companies.")
     + box(18, 70, 261, inner=cells, cls="logos"))

# 27–28 Testimonials -----------------------------------------------------
quotes = [
    ("cgi", "CGI Information Systems", "Pleasure working with BigGift, prompt and efficient service, responsive relationship management. Sales and production teams did excellent work. Looking forward to more exclusive customization in the future."),
    ("oracle", "Oracle India", "Thank you so very much for delivering the materials on time for our program. Really appreciate your efforts."),
    ("ring_central", "RingCentral", "I extend my sincere gratitude to you and your team for the honest efforts and impeccable timing in delivering the gifts. Your commitment to excellence has made it a great experience for us."),
    ("tesco", "Tesco Hindustan Service Centre", "Thank you for the support during our 10-year celebration at HSC. We received positive feedback and look forward to working with you in the future."),
    ("logix_health", "LogixHealth Solutions", "Your timely deliveries have always been appreciated. We would like to thank you for the seamless bulk order and delivery of the sleeveless jackets with branding. We are highly impressed with the cooperation and support of your team."),
    ("health_edge", "HealthEdge", "Impressed with the extensive gifting options and prompt delivery. Quality and packaging were excellent. Your team's responsiveness in addressing concerns was appreciated by employees."),
    ("syniti", "Syniti", "The products are very nice and the packaging is perfect. You and your team have done exceptional work this time too. Thanks again for all the work you have put into this."),
    ("huawei", "Huawei Technologies India", "Excellent experience with timely execution of gifting requirements and maintaining high-quality standards."),
]
for title, chunk in (("In their <em>words.</em>", quotes[:4]), ("Promises <em>delivered.</em>", quotes[4:])):
    cells = "".join(f'<div><p>“{q}”</p><footer>{img(f"logos/{logo}.png", alt=name)}<span>{name}</span></footer></div>' for logo, name, q in chunk)
    page(head("Client testimonials", title, w=200) + box(18, 56, 261, inner=cells, cls="quotes"))

# 29 Policies ------------------------------------------------------------
environment = ["Keep the impact of our operations on the environment to a minimum.",
               "Actively promote biodegradable and eco-friendly products.",
               "Pursue better energy efficiency through monitoring and control.",
               "Prevent pollution and handle and dispose of hazardous waste properly.",
               "Offer products with environment-friendly messages at subsidised rates.",
               "Adhere to all applicable environmental laws and regulations."]
page(head("Our policies", "Quality and <em>environment.</em>", w=220)
     + box(18, 62, 122, inner="<h3>Quality policy</h3><p>At BIGGIFT, our goal is simple: make our customers happy. Everyone here is on board with this commitment.</p>"
           "<p>We are always looking to get better, in how we work, the products we offer and the services we provide, to meet and exceed what our customers expect. We see our customers as partners in this journey.</p>"
           "<p>Before anything is sent out, we check and double-check that it is right. This is how we keep our promise of excellence.</p>", cls="policy")
     + box(157, 62, 122, inner="<h3>Environment policy</h3><p>We work closely with our corporate clients and align with their values and culture. We will:</p><ul>"
           + "".join(f"<li>{e}</li>" for e in environment) + "</ul>", cls="policy"))

# 30 Contact -------------------------------------------------------------
contact = [("Website", '<a href="https://www.biggift.in">www.biggift.in</a>'),
           ("Phone and WhatsApp", '<a href="https://wa.me/919341362214">+91 93413 62214</a>'),
           ("Email", '<a href="mailto:connect@multimarketing.in">connect@multimarketing.in</a>'),
           ("Office", "1st Floor, No. 161, 4th Cross Road, Lal Bagh Road, K.S. Garden, Sudhama Nagar, Bengaluru, Karnataka 560027")]
rows = "".join(f"<div><span>{k}</span><b>{v}</b></div>" for k, v in contact)
page(box(0, 0, 118, 210, img("big_gift_tm.svg", "width:74mm;filter:brightness(0) invert(1)", alt="BIGGIFT")
         + "<p>Think Gift. Think Big.<br>Think BIGGIFT.</p>", "back")
     + box(138, 28, 141, inner='<div class="kicker">Contact us</div><h2>Thank <em>you.</em></h2><p class="intro">Tell us the occasion, the quantity and the date. We will take it from there.</p>')
     + box(138, 96, 141, inner=rows, cls="contact")
     + box(138, 192, 141, inner="A Multi Marketing brand · Some photography: Freepik", cls="small"), folio=False)

assert len(PAGES) == 30, f"expected 30 pages, got {len(PAGES)}"

CSS = """
@page{size:297mm 210mm;margin:0}
*{margin:0;padding:0;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
:root{--red:#DA251C;--ink:#1d1d20;--grey:#63636b;--line:#e4e2df;--paper:#FBF9F6}
html{background:#2b2b2f}
body{font-family:Poppins,sans-serif;color:var(--ink);padding:6mm 0}
.page{width:297mm;height:210mm;position:relative;overflow:hidden;background:var(--paper);margin:0 auto 6mm;break-after:page}
.page:last-child{break-after:auto;margin-bottom:0}
img{display:block}a{color:inherit;text-decoration:none}ul{list-style:none}
.abs{position:absolute}.fill{width:100%;height:100%;object-fit:cover}
.kicker{font-size:8.5pt;font-weight:600;letter-spacing:.24em;text-transform:uppercase;color:var(--red)}
h1{font-size:54pt;line-height:1.02;font-weight:700;letter-spacing:-.025em;margin-top:6mm}
h2{font-size:32pt;line-height:1.1;font-weight:700;letter-spacing:-.02em;margin-top:4mm}
h3{font-size:11.5pt;font-weight:600;line-height:1.35}
em{font-style:normal;color:var(--red)}
p{font-size:10pt;line-height:1.72;color:#3c3c42}p+p{margin-top:3.5mm}
.intro{margin-top:5mm;font-size:10.5pt}
.small{font-size:8.5pt;color:var(--grey);margin-top:6mm}.abs.small{margin:0}
.cap{font-size:8pt;color:var(--grey);margin-top:2.5mm}
.tagline{font-size:12pt;font-weight:600}
.folio{position:absolute;left:18mm;bottom:5mm;display:flex;gap:6mm;align-items:center;font-size:7pt;letter-spacing:.14em;text-transform:uppercase;color:var(--grey)}
.folio b{color:var(--red);font-weight:600}
.folio-right .folio{left:auto;right:18mm}
.strapline{font-size:13pt;font-style:italic;color:var(--grey);text-align:center;margin-top:5mm}
.stats{display:grid;border-top:.35mm solid var(--ink)}
.stats div{padding-top:4mm}.stats b{display:block;font-size:24pt;font-weight:300;line-height:1.2}.stats span{font-size:8pt;color:var(--grey)}
.items{margin-top:7mm}
.items li{display:flex;gap:4mm;padding:2.7mm 0;border-top:.25mm solid var(--line);font-size:10pt;font-weight:500}
.items i{font-style:normal;color:var(--red);font-size:8pt;font-weight:600;width:5mm;padding-top:.6mm}
.mosaic{display:grid;gap:2.5mm}
.tile{display:flex;flex-direction:column;min-width:0;min-height:0}
.tile div{flex:1;min-height:0;position:relative;background:#fff}
.tile img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.tile.contain img{object-fit:contain;padding:1.5mm}
.tile figcaption{font-size:7.5pt;color:var(--grey);padding-top:1mm;line-height:1.4}
.toc{display:grid;grid-template-columns:repeat(4,1fr);gap:9mm}
.toc h3{border-top:.5mm solid var(--ink);padding:3mm 0 3mm}
.toc li{display:flex;justify-content:space-between;gap:3mm;padding:3mm 0;border-bottom:.25mm solid var(--line);font-size:9.5pt}
.toc b{color:var(--red);font-weight:600}
blockquote{font-size:19pt;line-height:1.45;font-weight:500;letter-spacing:-.01em;margin-top:7mm}
.sign{margin-top:7mm}
.numbers{display:grid;grid-template-columns:repeat(4,1fr);gap:10mm 8mm}
.numbers div{border-top:.35mm solid var(--ink);padding-top:4mm}
.numbers b{display:block;font-size:38pt;font-weight:300;line-height:1.15;letter-spacing:-.02em}
.numbers span{font-size:9pt;color:var(--grey)}
.badge{font-size:10pt;border-left:1mm solid var(--red);padding:1mm 0 1mm 4mm}
.cards{display:grid;gap:8mm}
.cards.three{grid-template-columns:repeat(3,1fr)}.cards.four{grid-template-columns:repeat(4,1fr);gap:7mm}
.cards>div{border-top:.35mm solid var(--ink);padding-top:3.5mm;min-height:38mm}
.cards i{display:block;font-style:normal;font-size:8pt;font-weight:600;color:var(--red);margin-bottom:1.5mm}
.cards p{font-size:9pt;margin-top:2mm}
.rows>div{border-top:.25mm solid var(--line);padding:3.5mm 0}
.rows p{font-size:9pt;margin-top:.5mm}
.strip{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}
.strip img{width:100%;height:82mm;object-fit:cover}
.strip figcaption{font-size:8pt;color:var(--grey);margin-top:2.5mm}
.timeline{display:grid;grid-template-columns:repeat(9,1fr)}
.timeline:before{content:"";position:absolute;left:0;right:0;top:50%;height:.7mm;background:var(--red)}
.timeline>div{position:relative}
.timeline>div:after{content:"";position:absolute;left:1.3mm;top:calc(50% - 1.4mm);width:3.5mm;height:3.5mm;border-radius:50%;background:#fff;border:.8mm solid var(--red)}
.timeline span{position:absolute;left:3mm;width:52mm;border-left:.25mm solid #bbb8b3;padding-left:3mm}
.timeline .up span{bottom:50%;padding-bottom:9mm}.timeline .down span{top:50%;padding-top:9mm}
.timeline>div:nth-last-child(-n+1) span{width:28mm}
.timeline b{font-size:13pt;font-weight:700;color:var(--red);display:block}
.timeline h3{font-size:9.5pt}.timeline p{font-size:7.8pt;line-height:1.55;margin-top:1mm}
.half{padding:55mm 20mm 0}
.half p{font-size:17pt;line-height:1.6;margin-top:8mm}
.half.light{background:var(--paper)}
.half.red{background:var(--red)}.half.red p,.half.red .kicker{color:#fff}
.swatches>div{display:grid;grid-template-columns:12mm 22mm 1fr;gap:4mm;align-items:center;padding:4mm 0;border-top:.25mm solid var(--line)}
.swatches i{width:12mm;height:12mm;border-radius:50%}.swatches p{font-size:9pt}
.range{display:grid;grid-template-columns:repeat(3,1fr);gap:5mm}
.range img{width:100%;height:58mm;object-fit:cover;background:#fff}
.range figcaption{display:flex;justify-content:space-between;font-size:10pt;font-weight:600;padding-top:2mm}
.range b{color:var(--red)}
table{width:100%;border-collapse:collapse;font-size:10pt}
th,td{text-align:left;padding:5mm 0;border-bottom:.25mm solid var(--line);vertical-align:top}
th{font-weight:600;width:34%}td:last-child{text-align:right;font-weight:600;color:var(--red);width:22%}
thead th,thead td,thead td:last-child{font-size:8pt;font-weight:500;color:var(--grey);border-bottom:.35mm solid var(--ink);padding:0 0 2.5mm}
.methods{display:grid;grid-template-columns:repeat(4,1fr);gap:5mm}
.methods img{width:100%;height:49mm;object-fit:cover;background:#fff}
.methods figcaption{font-size:9.5pt;font-weight:500;margin-top:2mm}
.methods .note{height:49mm;background:var(--red);color:#fff;padding:5mm;display:flex;flex-direction:column;justify-content:flex-end;font-size:9pt}
.methods .note b{font-size:13pt}
.gantt .row{display:grid;grid-template-columns:78mm 1fr;align-items:center;border-top:.25mm solid var(--line);padding:3.5mm 0}
.gantt span{font-size:10.5pt;font-weight:600}.gantt small{display:block;font-weight:400;font-size:8.5pt;color:var(--grey)}
.gantt .row>div{position:relative;height:9mm}
.gantt i{position:absolute;top:0;height:100%;background:var(--red);border-radius:1.5mm}
.gantt i.buf{background:#f6d0ce}
.brand{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 22mm}
.brand .kicker{margin:12mm 0 5mm}
.brand.green{background:#EEF7EE}.brand.green .kicker{color:#15803D}
.brand.dark{background:#1c1c20}.brand.dark p{color:#d9d9de}.brand.dark .kicker{color:#E3C463}
.logos{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm}
.logos div{height:27mm;background:#fff;display:flex;align-items:center;justify-content:center;border:.25mm solid var(--line)}
.logos img{max-width:44mm;max-height:17mm;object-fit:contain}
.quotes{display:grid;grid-template-columns:1fr 1fr;gap:6mm}
.quotes>div{background:#fff;border-top:.8mm solid var(--red);padding:6mm;height:65mm;display:flex;flex-direction:column;justify-content:space-between}
.quotes p{font-size:10.5pt}
.quotes footer{display:flex;align-items:center;gap:4mm;font-size:8.5pt;font-weight:600}
.quotes footer img{height:11mm;width:28mm;object-fit:contain;object-position:left}
.policy h3{border-top:.35mm solid var(--ink);padding:3.5mm 0}
.policy p,.policy li{font-size:9.5pt;line-height:1.7}
.policy li{padding:2mm 0 2mm 5mm;position:relative;color:#3c3c42}
.policy li:before{content:"";position:absolute;left:0;top:4.6mm;width:1.8mm;height:1.8mm;background:var(--red)}
.back{background:var(--red);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center}
.back p{color:#fff;margin-top:14mm;text-align:center;font-size:14pt;font-weight:600}
.contact>div{display:grid;grid-template-columns:36mm 1fr;gap:4mm;padding:4mm 0;border-top:.25mm solid var(--line)}
.contact span{font-size:8.5pt;color:var(--grey);padding-top:.6mm}.contact b{font-size:10.5pt;font-weight:600;line-height:1.6}
@media print{html{background:none}body{padding:0}.page{margin:0 auto}}
"""
# Shrink pages to fit narrow windows without any script (screen only).
CSS += "".join(f"@media screen and (max-width:{int(1160 * z)}px){{.page{{zoom:{z - .1:.1f}}}}}"
               for z in (1.0, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4))

FONTS = "".join(
    f"@font-face{{font-family:Poppins;font-weight:{w};src:url(data:font/ttf;base64,"
    f"{base64.b64encode((ASSETS / 'fonts' / f'poppins-{w}.ttf').read_bytes()).decode()}) format('truetype')}}"
    for w in (300, 400, 500, 600, 700))

out = ROOT / "biggift-profile.html"
out.write_text('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
               '<meta name="viewport" content="width=device-width,initial-scale=1">\n'
               f"<title>BIGGIFT — Company Profile</title>\n<style>{FONTS}{CSS}</style>\n</head>\n<body>\n"
               + "\n".join(PAGES) + "\n</body>\n</html>\n", encoding="utf-8")
print(out.name, f"{out.stat().st_size / 1e6:.1f} MB", len(PAGES), "pages")
