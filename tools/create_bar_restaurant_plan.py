from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle, KeepTogether

OUT = Path("output/pdf/bar-restaurant-workflow-plan.pdf")
OUT.parent.mkdir(parents=True, exist_ok=True)

NAVY = colors.HexColor("#102A43")
TEAL = colors.HexColor("#007C83")
GOLD = colors.HexColor("#D69E2E")
INK = colors.HexColor("#243B53")
MUTED = colors.HexColor("#627D98")
MIST = colors.HexColor("#F0F4F8")
LINE = colors.HexColor("#D9E2EC")

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name="TitleX", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=30, leading=35, textColor=NAVY, spaceAfter=10))
styles.add(ParagraphStyle(name="SubX", parent=styles["BodyText"], fontName="Helvetica", fontSize=13, leading=19, textColor=MUTED))
styles.add(ParagraphStyle(name="H1X", parent=styles["Heading1"], fontName="Helvetica-Bold", fontSize=20, leading=25, textColor=NAVY, spaceBefore=5, spaceAfter=12))
styles.add(ParagraphStyle(name="H2X", parent=styles["Heading2"], fontName="Helvetica-Bold", fontSize=12, leading=16, textColor=TEAL, spaceBefore=12, spaceAfter=5))
styles.add(ParagraphStyle(name="BodyX", parent=styles["BodyText"], fontName="Helvetica", fontSize=9.4, leading=14, textColor=INK, spaceAfter=6))
styles.add(ParagraphStyle(name="SmallX", parent=styles["BodyText"], fontName="Helvetica", fontSize=8, leading=10.5, textColor=MUTED))
styles.add(ParagraphStyle(name="Callout", parent=styles["BodyText"], fontName="Helvetica-Bold", fontSize=10, leading=15, textColor=NAVY, backColor=colors.HexColor("#E6FFFA"), borderColor=colors.HexColor("#B2F5EA"), borderWidth=0.5, borderPadding=9, spaceBefore=8, spaceAfter=10))

def p(txt, style="BodyX"):
    return Paragraph(txt, styles[style])

def bullet(txt):
    return Paragraph("<font color='#007C83'>•</font> " + txt, styles["BodyX"])

def table(headers, rows, widths=None):
    data = [[p(h, "SmallX") for h in headers]] + [[p(str(c), "SmallX") for c in row] for row in rows]
    t = Table(data, colWidths=widths, repeatRows=1, hAlign="LEFT")
    t.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), NAVY), ("TEXTCOLOR", (0,0), (-1,0), colors.white),
        ("FONTNAME", (0,0), (-1,0), "Helvetica-Bold"), ("VALIGN", (0,0), (-1,-1), "TOP"),
        ("GRID", (0,0), (-1,-1), 0.35, LINE), ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.white, MIST]),
        ("LEFTPADDING", (0,0), (-1,-1), 6), ("RIGHTPADDING", (0,0), (-1,-1), 6),
        ("TOPPADDING", (0,0), (-1,-1), 6), ("BOTTOMPADDING", (0,0), (-1,-1), 6),
    ]))
    return t

def section(title, intro=None):
    flow.append(p(title, "H1X"))
    if intro: flow.append(p(intro))

def footer(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(LINE); canvas.line(18*mm, 14*mm, 192*mm, 14*mm)
    canvas.setFont("Helvetica", 8); canvas.setFillColor(MUTED)
    canvas.drawString(18*mm, 8.5*mm, "CAMET ERP | Bar & Restaurant Workflow Plan")
    canvas.drawRightString(192*mm, 8.5*mm, f"Page {doc.page}")
    canvas.restoreState()

doc = SimpleDocTemplate(str(OUT), pagesize=A4, leftMargin=18*mm, rightMargin=18*mm, topMargin=17*mm, bottomMargin=20*mm)
flow = []

# Cover
flow += [Spacer(1, 25*mm), p("CAMET ERP", "H2X"), Spacer(1, 4*mm), p("Bar & Restaurant\nWorkflow Plan", "TitleX"), p("A standalone operational module proposal - designed for different service styles, controls, and user interfaces.", "SubX"), Spacer(1, 18*mm)]
flow.append(Table([[p("Recommendation", "H2X"), p("Build a new Bar & Restaurant module that shares core ERP data but owns its own workflows and UI.", "BodyX")]], colWidths=[43*mm, 128*mm], style=[("BACKGROUND",(0,0),(-1,-1),MIST),("BOX",(0,0),(-1,-1),0.5,LINE),("VALIGN",(0,0),(-1,-1),"TOP"),("LEFTPADDING",(0,0),(-1,-1),10),("RIGHTPADDING",(0,0),(-1,-1),10),("TOPPADDING",(0,0),(-1,-1),10),("BOTTOMPADDING",(0,0),(-1,-1),10)]))
flow += [Spacer(1, 18*mm), p("Prepared as a product and implementation blueprint", "SmallX"), p("December 2026", "SmallX"), PageBreak()]

section("1. Executive decision", "The existing Restaurant area should not be stretched into a bar solution. A bar has fast counter service, item modifiers, recipe-level stock consumption, age/authorization controls, tab settlement, complimentary rounds, and shift-level cash accountability. Restaurant service needs table pacing, kitchen routing, courses, and guest experience flows.")
flow.append(p("Create a <b>single new operational module</b> with two clearly separated workspaces: <b>Restaurant Service</b> and <b>Bar Service</b>. Both use shared master data and finance integrations, but each owns its screen layout, statuses, permissions, and operational rules.", "Callout"))
flow.append(table(["Shared platform", "Restaurant workspace", "Bar workspace"], [
    ["Items, customers, taxes, payments, outlets, users, stock ledger, accounting, reports", "Floor plan, tables, reservations, KOT, course firing, runner flow", "Counter tabs, quick sell, drinks menu, measures/recipes, bar tickets, shift close"],
    ["One customer and inventory truth", "Optimized for seated dining", "Optimized for rapid high-volume service"],
], [57*mm, 57*mm, 57*mm]))

section("2. Product scope and success", "The first release should operate an outlet from opening till close without offline registers or manual stock sheets.")
flow += [bullet("Cut order-to-bill time for bar counter sales; support a new drink sale in no more than three taps after customer selection."), bullet("Maintain a live, auditable quantity and value position for bottles, kegs, mixers, food ingredients, and prepared menu items."), bullet("Give managers a real-time view of open tables/tabs, exception activity, cash exposure, waste, and stock variances."), bullet("Keep a single customer, tax, payment, and accounting record across hotel, restaurant, and bar operations."), Spacer(1,4*mm)]
flow.append(p("Out of scope for phase 1: delivery marketplace integration, self-service QR ordering, loyalty engine, and advanced demand forecasting. Design APIs and data models so they can be added later.", "Callout"))

section("3. Users, roles, and permissions")
flow.append(table(["Role", "Primary actions", "Control boundary"], [
    ["Cashier / Steward", "Open table/tab, take order, print bill, collect payment", "Cannot change prices, delete settled bills, or adjust stock"],
    ["Bartender", "Accept bar tickets, make/complete drinks, record breakage", "Cannot void orders or perform cash close"],
    ["Chef / Kitchen user", "Accept KOT, progress food items, mark unavailable", "Sees food queue only"],
    ["Shift manager", "Approve voids, discounts, comps, transfers, close shift", "Approval reason and audit trail mandatory"],
    ["Storekeeper", "Receive, transfer, count, adjust inventory", "Stock adjustments need manager approval"],
    ["Outlet manager / Admin", "Configure menu, recipes, taxes, users, reports", "Separation of duty for user setup and reconciliation"],
], [34*mm, 76*mm, 61*mm]))

section("4. Information architecture", "The module lands as a first-class item in the ERP navigation, not inside the existing Restaurant pages.")
flow.append(table(["Area", "Core screens", "Why it is separate"], [
    ["Service hub", "Outlet selector, live KPIs, open tables/tabs, queue alerts", "Starts each shift with the operational state"],
    ["Restaurant", "Floor plan, table order, KOT board, reservations, bill", "Spatial table service and kitchen coordination"],
    ["Bar", "Counter POS, tab rail, drink builder, bar ticket board, bottle view", "Rapid selling and drink-production controls"],
    ["Inventory", "Receiving, transfers, stock count, variance, bottle conversion", "Controls stock independent of service UI"],
    ["Management", "Shift close, approvals, day close, dashboards, reports", "Controls, reconciliation, decisions"],
    ["Setup", "Menus, modifiers, recipes, printers, floor, outlets, taxes", "Admin-only master configuration"],
], [33*mm, 77*mm, 61*mm]))

section("5. Shared transaction lifecycle", "Every sale follows the same financial and audit backbone, while Restaurant and Bar can use their own service states.")
flow.append(p("<b>Open shift</b> → <b>Create service check</b> → <b>Add items and modifiers</b> → <b>Route production ticket</b> → <b>Fulfil items</b> → <b>Apply approved exception</b> → <b>Settle bill</b> → <b>Post stock and accounts</b> → <b>Reconcile / close shift</b>", "Callout"))
flow.append(table(["Event", "System action", "Required audit data"], [
    ["Check created", "Allocates unique check number and owner", "User, outlet, device, timestamp"],
    ["Item fired", "Routes food to kitchen and drinks to bar; reserves stock", "Station, item, modifier, sequence"],
    ["Item fulfilled", "Updates ticket status and consumption", "Maker, completion time, exception if any"],
    ["Settlement", "Captures split payment and posts ledger entries", "Tender, reference, cashier, guest"],
    ["Void/discount/comp", "Reverses or adjusts value and releases stock as policy permits", "Approver, reason, before/after values"],
], [34*mm, 76*mm, 61*mm]))

section("6. Restaurant workflow", "The Restaurant workspace prioritizes the guest journey and kitchen timing.")
flow += [p("<b>A. Open service</b> - Host selects outlet and floor; sees table colors: available, seated, ordered, waiting, billed, payment pending. A new table creates one service check and captures covers, guest name/contact if available, and waiter."),
         p("<b>B. Take order</b> - Waiter opens a table, selects categories and items, sets modifiers/allergies/seat number, then sends. The screen groups items into food and beverage routes without making staff think about printer logic."),
         p("<b>C. Produce and serve</b> - Kitchen display uses New → Preparing → Ready → Served. A runner or waiter marks delivery. Optional course controls hold starters/mains/desserts and fire them intentionally."),
         p("<b>D. Manage the table</b> - Transfer table, merge/split checks, move items by seat, add note, re-fire, mark unavailable. Any void or price override follows approval policy."),
         p("<b>E. Bill and close</b> - Support split by item/seat/equal amount, cash/card/UPI/room charge, tip/service charge, invoice print/email, then table returns to cleaning/available state."), Spacer(1,4*mm)]
flow.append(p("Restaurant UI: a visual floor plan on desktop/tablet, table-centric order panel, strong kitchen-status chips, and a calm service-oriented palette. The primary unit is the <b>table</b>.", "Callout"))

section("7. Bar workflow", "The Bar workspace prioritizes speed, open tabs, drink accuracy, and shift accountability. It must not look or behave like the floor-plan restaurant UI.")
flow += [p("<b>A. Start shift</b> - Cashier/bartender chooses outlet and till, enters float, confirms assigned cash drawer and starting bottle/critical stock count. System opens the bar shift."),
         p("<b>B. Choose selling mode</b> - The landing screen offers <b>Quick Sale</b>, <b>New Tab</b>, <b>Room Charge</b>, and <b>Existing Tab</b>. Quick Sale defaults to immediate payment; a tab keeps a running check under guest/name/seat/member reference."),
         p("<b>C. Build drink order</b> - Fast category grid (beer, wine, spirits, cocktails, soft drinks, food). Selecting a spirit exposes measure (30/60/90 ml), mixer, ice, garnish and price. Cocktails use recipe definitions; packaged bottles/cans are simple SKU sales."),
         p("<b>D. Send bar ticket</b> - Paid quick sales may print a production ticket before settlement if needed. Tabs always create a bar ticket. Bartender sees New → Making → Ready → Served with elapsed-time indicator."),
         p("<b>E. Handle exceptions</b> - Breakage, spillage, complimentary drink, staff drink, wrong-pour and return use dedicated reason codes. Stock movement and an approval event are created together; no invisible adjustment."),
         p("<b>F. Settle and close</b> - Resolve tab by payment, room charge, or approved transfer. At shift close, system compares expected tender with counted tender and expected measures/bottles with physical count, then locks the shift after manager sign-off."), Spacer(1,4*mm)]
flow.append(p("Bar UI: a dense but readable counter POS with persistent tab rail, large category keys, one-tap measures, order timer, drink ticket status, and a compact stock warning strip. The primary unit is the <b>tab / sale</b>.", "Callout"))

section("8. Inventory, recipes, and bar controls")
flow.append(table(["Inventory pattern", "System behavior", "Example"], [
    ["Packaged unit", "Deduct one SKU at fulfilment/settlement policy", "One bottle of beer, one can of soda"],
    ["Measured pour", "Deduct recipe component by configured measure", "60 ml whisky deducts 60 ml from its open bottle quantity"],
    ["Cocktail recipe", "Deduct each ingredient and optionally garnish", "Mojito: rum + syrup + lime + mint + soda"],
    ["Bottle service", "Deduct bottle; track associated mixers as separate/complimentary policy", "750 ml premium spirit at table"],
    ["Food menu item", "Deduct recipe ingredients or finished good", "Burger deducts bun, patty, cheese, garnish"],
], [38*mm, 78*mm, 55*mm]))
flow += [p("Stock states: <b>on hand</b>, <b>reserved</b>, <b>issued to bar</b>, <b>consumed</b>, <b>waste</b>, <b>returned</b>, and <b>variance</b>. Track unit conversions (case → bottle → ml; keg → ml; pack → each) centrally."), p("Controls: threshold alerts, unavailable item toggle, maker/checker receiving, cycle counts, blind count option, reason-coded adjustment, and a variance report by outlet, product, user, and shift.")]

section("9. Data model and integrations")
flow.append(table(["Domain", "Key records", "Integration / rule"], [
    ["Configuration", "Outlet, station, floor, table, menu, item, modifier, recipe, tax", "Versioned menu/recipe rules; outlet availability"],
    ["Service", "Check, check item, ticket, fulfilment, tab, reservation", "Restaurant uses table/seat; Bar uses tab/guest/till"],
    ["Inventory", "Stock ledger, batch, conversion, transfer, count, variance, waste", "Each fulfilment/exception produces traceable movement"],
    ["Payments", "Tender, split, refund, room charge, settlement batch", "Use existing ERP payment and customer records"],
    ["Finance", "Sales, tax, service charge, discount, COGS, cash over/short", "Post mapped journals only when settled/closed by policy"],
    ["Audit", "Approval, status event, device event, print event", "Append-only history visible to managers"],
], [31*mm, 78*mm, 62*mm]))

section("10. UI design system", "Use one design language for brand consistency, but give each workspace an unmistakably different working rhythm.")
flow.append(table(["Design element", "Restaurant", "Bar"], [
    ["Primary canvas", "Floor plan and table cards", "Product grid and tab rail"],
    ["Visual density", "Moderate; guest and course context", "High; rapid one-hand operation"],
    ["Status model", "Table and kitchen state", "Ticket timer, tab state, stock warning"],
    ["Navigation", "Tables, KOT, reservations, bills", "Quick sale, tabs, tickets, shift"],
    ["Color cues", "Service progression and table occupancy", "Urgency, production queue, exception severity"],
    ["Device target", "Tablet and desktop at floor/host stand", "Touch POS at counter plus desktop back-office"],
], [35*mm, 68*mm, 68*mm]))
flow += [p("Non-negotiables: large touch targets, keyboard shortcuts for cashier use, no modal overload during ordering, offline/error-safe retry feedback, visible printer state, and a confirmation only for actions that cost money or alter stock."), p("Accessibility: color is never the only status signal; use labels/icons, minimum 4.5:1 contrast for text, and a high-contrast POS mode.")]

section("11. Reports and operational dashboards")
flow.append(table(["Audience", "Must-have view", "Decision enabled"], [
    ["Shift manager", "Live sales, open checks, ticket aging, tender mix, exceptions", "Intervene during service"],
    ["Bar manager", "Top drinks, pour/recipe usage, open bottles, waste, variance", "Protect margin and availability"],
    ["Restaurant manager", "Table turns, covers, average check, KOT time, voids", "Improve service throughput"],
    ["Finance", "Daily sales/tax, tender reconciliation, discounts/comps, room charges", "Close books accurately"],
    ["Owner", "Outlet comparison, category margin, peak hours, staff performance", "Plan pricing and staffing"],
], [33*mm, 83*mm, 55*mm]))

section("12. Delivery roadmap", "Build in sequenced releases so operations can validate the new workflow before sophisticated controls arrive.")
flow.append(table(["Phase", "Outcome", "Included"], [
    ["0. Discovery - 1 to 2 weeks", "Validated operating rules", "Outlet observations, menu/recipe mapping, printer and payment decisions, permission matrix, clickable prototypes"],
    ["1. Foundation - 3 weeks", "Safe shared platform", "New module shell, outlets/stations, menus/items/modifiers, users/roles, audit events, stock ledger integration"],
    ["2. Restaurant MVP - 4 weeks", "Table-to-bill service", "Floor plan, order entry, KOT, bill/split settlement, approvals, core reports"],
    ["3. Bar MVP - 4 weeks", "Counter-to-close service", "Quick sale, tabs, bar tickets, measure/recipe logic, shift/till close, exception flows"],
    ["4. Controls and polish - 3 weeks", "Reliable rollout", "Counts/variance, room charge, dashboards, performance hardening, training, pilot fixes"],
], [35*mm, 43*mm, 93*mm]))
flow.append(p("Estimated implementation sequence: 15 to 16 weeks with a product owner, UX designer, frontend developer, backend developer, QA, and an operations representative available for daily validation. Final dates depend on payment, printer, room-charge, and accounting integration readiness.", "Callout"))

section("13. Acceptance criteria and rollout", "Do not go live based solely on screen completion. Go live when real shift scenarios reconcile correctly.")
flow += [bullet("A waiter can open a table, route food/drinks, transfer/split, settle mixed tender, and issue an invoice with correct tax."), bullet("A bartender can complete a quick sale or tab, use a measure or cocktail recipe, and see the correct ticket and stock deduction."), bullet("Every void, discount, comp, breakage, and adjustment has an allowed role, reason, approver where required, and visible audit history."), bullet("Expected cash/card/UPI/room-charge totals reconcile to settlement and shift close; an unresolved difference cannot be silently closed."), bullet("A physical count produces an explainable variance report by item and outlet."), bullet("Outlet pilot users complete a controlled opening-to-close shift with no severity-one defect and sign off operating procedures."), Spacer(1,5*mm)]
flow.append(p("Rollout approach: configure one pilot outlet → migrate menu, recipes, opening stock and users → train by role using a sandbox → run parallel reporting for 3 to 7 days → cut over at a shift boundary → provide floor support for the first operating week → expand outlet by outlet.", "Callout"))

section("14. Immediate next decisions", "These decisions unlock detailed UX and development estimates.")
flow.append(table(["Decision", "Owner", "Recommended default"], [
    ["Operating model", "Business lead", "One module, separate Restaurant and Bar workspaces"],
    ["Stock policy", "Bar manager + finance", "Consume on fulfilment; report reservations separately"],
    ["Measure policy", "Bar manager", "Configured standard measures with controlled custom pours"],
    ["Approval policy", "Management", "Manager approval for voids, deep discounts, comps, price override, and stock variance"],
    ["Hardware", "IT / outlet lead", "Touch POS, receipt/KOT/bar printers, cash drawer, barcode scanner where relevant"],
    ["Pilot outlet", "Operations", "Choose the outlet with stable menu, engaged staff, and representative volume"],
], [47*mm, 45*mm, 79*mm]))
flow += [Spacer(1,8*mm), p("Recommended next step: hold a 90-minute workflow workshop with bar manager, restaurant manager, cashier lead, storekeeper, finance, and the development team. Use this plan to finalize the decisions above, then create wireframes for the Restaurant floor plan and Bar counter POS before coding.", "Callout")]

doc.build(flow, onFirstPage=footer, onLaterPages=footer)
print(OUT.resolve())
