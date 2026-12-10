import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

const out = path.resolve('output/pdf/final-bar-restaurant-workflow.pdf');
fs.mkdirSync(path.dirname(out), { recursive: true });
const d = new PDFDocument({ size: 'A4', margin: 52, bufferPages: true, info: { Title: 'CAMET ERP - Final Bar and Restaurant Workflow', Author: 'CAMET ERP' } });
d.pipe(fs.createWriteStream(out));
const navy='#102A43', teal='#007C83', ink='#243B53', muted='#627D98', mist='#F0F4F8', line='#D9E2EC';
const W=d.page.width-104, B=d.page.height-62;
function footer(){const y=d.y,m=d.page.margins.bottom;d.strokeColor(line).lineWidth(.5).moveTo(52,d.page.height-40).lineTo(d.page.width-52,d.page.height-40).stroke();d.page.margins.bottom=0;d.fillColor(muted).font('Helvetica').fontSize(8).text('CAMET ERP | Final Bar and Restaurant Workflow',52,d.page.height-31,{width:320,lineBreak:false});d.page.margins.bottom=m;d.y=y;}
function pg(){footer();d.addPage();}
function need(h=24){if(d.y+h>B)pg();}
function txt(s,size=9.5,c=ink,o={}){need(o.height||23);d.fillColor(c).font(o.bold?'Helvetica-Bold':'Helvetica').fontSize(size).text(s,{width:W,lineGap:o.gap===undefined?3:o.gap,...o});}
function h(s,intro){need(62);d.x=52;d.fillColor(navy).font('Helvetica-Bold').fontSize(19).text(s,{width:W});d.moveDown(.25);if(intro)txt(intro);d.moveDown(.3);}
function bullet(s){need(28);d.fillColor(teal).font('Helvetica-Bold').fontSize(11).text('-',58,d.y,{continued:true});d.fillColor(ink).font('Helvetica').fontSize(9.4).text('  '+s,{width:W-10,lineGap:3});d.moveDown(.12);}
function call(s){need(62);d.font('Helvetica-Bold').fontSize(10);const y=d.y, ht=d.heightOfString(s,{width:W-22,lineGap:3})+19;d.rect(52,y,W,ht).fill('#E6FFFA');d.strokeColor('#B2F5EA').rect(52,y,W,ht).stroke();d.fillColor(navy).font('Helvetica-Bold').fontSize(10).text(s,63,y+9,{width:W-22,lineGap:3});d.x=52;d.y=y+ht+9;}
function table(head,rows,widths){const pad=5;const rh=(r,hd)=>Math.max(...r.map((x,i)=>d.heightOfString(x,{width:widths[i]-2*pad,lineGap:2})),hd?11:10)+2*pad;const draw=(r,y,ht,hd,shade)=>{const cy=d.y;let x=52;r.forEach((v,i)=>{d.rect(x,y,widths[i],ht).fillAndStroke(hd?navy:(shade?mist:'#fff'),line);d.fillColor(hd?'#fff':ink).font(hd?'Helvetica-Bold':'Helvetica').fontSize(hd?8:7.5).text(v,x+pad,y+pad,{width:widths[i]-2*pad,height:ht-2*pad,lineGap:2,ellipsis:true});x+=widths[i];});d.x=52;d.y=cy;};const hh=rh(head,true);need(hh+8);draw(head,d.y,hh,true);d.y+=hh;rows.forEach((r,i)=>{const ht=rh(r,false);if(d.y+ht>B){pg();draw(head,d.y,hh,true);d.y+=hh;}draw(r,d.y,ht,false,i%2);d.y+=ht;});d.x=52;d.moveDown(.7);}

// Cover
d.y=126;d.fillColor(teal).font('Helvetica-Bold').fontSize(12).text('CAMET ERP');d.moveDown(.5);d.fillColor(navy).font('Helvetica-Bold').fontSize(30).text('Final Bar & Restaurant\nWorkflow', {lineGap:5});d.moveDown(.55);d.fillColor(muted).font('Helvetica').fontSize(13).text('Approved functional, operational, inventory, billing, and UI specification for a responsive multi-outlet POS module.',{width:435,lineGap:5});d.moveDown(2);call('Scope decision: build one new Bar + Restaurant window with a shared parent order and independent Food, Local Bar, Executive Bar, and Premium Bar sale records.');d.moveDown(4);d.fillColor(muted).font('Helvetica').fontSize(8).text('Final requirements confirmed in workflow discussions\nDecember 2026');pg();

h('1. Approved solution model','This is a new responsive Bar + Restaurant module. It is not a minor extension of the current Restaurant UI. The module shares ERP customer, hotel, finance, and user foundations but owns its POS workflow, stock controls, document series, printers, permissions, and screens.');
call('One parent order can contain Food and all Bar sections. Each section is internally independent for sale number, tax, status, stock effect, reporting, and print routing, while the guest can still receive one combined table bill.');
table(['Layer','Food','Bar sections'],[['Parent order','Table, guest, waiter, covers, seats, service mode','Same parent order; Local, Executive, and Premium may all participate'],['Production','Kitchen Order Ticket (KOT)','Bar Order Ticket (BOT) per assigned section/counter'],['Sale record','Food sale and food tax','One sale per bar section, with bar tax and stock trace'],['Customer bill','Combined or separate Food bill','Combined or separate section bill']],[115,198,197]);

h('2. Service modes and order lifecycle');
table(['Service mode','Identifier','Approved behavior'],[['Table dining','Floor-plan table + covers/seats','Multiple food and bar rounds; transfer, merge, split by seat/item/equal share'],['Counter / Bar tab','Named tab, token, or guest','Add rounds and settle later; must settle, transfer, or receive approval before shift close'],['Takeaway','Token and optional customer mobile','KOT/BOT, payment, handover, and takeaway reporting'],['Room charge','Active room + registered guest','Post linked Food and Bar sales to the room folio after verification']],[118,135,257]);
call('Lifecycle: create parent order -> add Food / Bar items -> send only new items to KOT and BOT -> production status -> settlement -> stock and financial posting -> controlled return/refund where needed.');

h('3. Food service and food inventory');
bullet('Food order lines support modifiers, add-ons, allergy/special notes, and course controls such as hold and fire later. These details print on the KOT.');
bullet('Kitchen status board: New -> Accepted -> Preparing -> Ready -> Served. Kitchen can mark an item unavailable/rejected with a mandatory reason and notify the waiter/cashier.');
bullet('Food inventory is included, but not deducted immediately on KOT. It is managed through kitchen production and end-of-day food consumption.');
table(['Food stock flow','Purpose','Priority'],[['Central food store -> kitchen issue','Makes raw materials available to kitchen','Planned'],['Production / preparation entry','Records raw material conversion to prepared/semi-finished items','Planned, lower priority'],['End-of-day consumption','Posts recipe/BOM or manual consumption against food sales','Planned; manual entry first'],['Wastage / variance','Records actual loss and review','Planned']],[170,225,115]);

h('4. Bar service and real-time stock');
bullet('Beverage types: peg/measure, full bottle, packaged beverage, cocktail recipe, and mixer/add-on. Bar service also supports ice, garnish, neat/on-the-rocks preference, and guest notes.');
bullet('Bar stock deducts when the bartender marks the BOT item Prepared/Served, not merely when the order is sent.');
bullet('A liquor item opens a fast panel for 30 ml, 60 ml, 90 ml, full bottle, cocktail, and add-on choices. Packaged products can add directly.');
table(['Bar type','Stock effect','Customer/BOT display'],[['Peg / measure','Deduct configured ml from open bottle balance','Brand + selected measure'],['Full bottle','Deduct one bottle','Brand + bottle size'],['Packaged sale','Deduct one unit','SKU / pack name'],['Cocktail','Deduct each configured recipe ingredient','Cocktail name + modifiers'],['Mixer / add-on','Deduct configured unit','Mixer or garnish line']],[100,235,175]);

h('5. Central liquor store and counter stock');
call('Supplier purchase -> Central liquor store -> Store-to-counter transfer -> Receiving counter confirmation -> Counter sales and approved movements -> Daily physical count -> Variance review');
table(['Function','Approved rule','Audit/control'],[['Purchase and return','Supplier, tax, charges, bottle quantity, purchase return, and central-store stock','Supplier and item-wise reports'],['Transfer','Storekeeper initiates; counter user confirms receipt before counter stock becomes available','Short/excess/rejection is recorded'],['Opening stock','Central store and every active counter can record sealed bottles and open-bottle ml','Date, user, and approval/audit record'],['Daily count','Counter counts bottles and open bottles','Expected versus physical variance'],['Exception','Spillage, breakage, comp, staff drink, return, adjustment','Saved pending approval; stock changes only after approval']],[108,245,157]);

pg();
h('6. Bar sections, tariffs, and counter configuration');
table(['Requirement','Local Bar','Executive Bar','Premium Bar'],[['Dedicated setup','Own stock, counter, BOT printer, selling rate, document series','Own stock, counter, BOT printer, selling rate, document series','Own stock, counter, BOT printer, selling rate, document series'],['Shared setup','Can share physical counter/printer through configuration','Can share physical counter/printer through configuration','Can share physical counter/printer through configuration'],['Rate selection','Normal / Happy Hour rate by item and measure','Normal / Happy Hour rate by item and measure','Normal / Happy Hour rate by item and measure']],[130,127,127,127]);
bullet('Happy Hour is in the first release. It automatically applies a configured rate by day, time, section, item, and peg/bottle option. After the period it returns to normal tariff.');
bullet('Counter staff cannot manually alter Happy Hour pricing. Authorized price overrides are logged with user, permission, reason, and before/after values.');

h('7. Billing, tax, payments, and exceptions');
table(['Capability','Approved behavior'],[['Billing','Food and each Bar section keep separate bill numbers; guest can choose a combined table bill or separate bills'],['Tax and service charge','Food and Bar taxes/subtotals remain separate. Prices can be tax inclusive/exclusive. Dine-in service charge is configurable and override is tracked'],['Payment','Combined payment, separate section payment, or split allocation across cash, card, UPI, room charge, and customer credit'],['Credit control','Optional credit limit and overdue block. Permission-based override is recorded'],['Discount','Item, section, or combined-bill discount with amount/percentage, reason, user, and affected sale type'],['Settled correction','Do not edit settled sale. Use tracked refund, return, or credit note for Food, Bar, or both'],['Void/cancellation','No approval required, but mandatory reason and complete user/time/status/stock history']],[160,350]);

h('8. KOT, BOT, bill printing, and document series');
bullet('Every Send action prints only the newly added Food lines to the Kitchen KOT and new beverage lines to the relevant Bar BOT.');
bullet('Printer routing is configurable per outlet: Kitchen, Bar section/counter, and Billing. Print status, failure, and every reprint are recorded.');
bullet('Number series are independent for Food KOT, each Bar BOT, Food bill, each Bar bill, combined table-bill reference, refund/credit note, and stock adjustment. Series reset every financial year with outlet/section prefixes.');
call('Customer bill format: Food and Bar sections show their own bill numbers, items, rates, quantities, tax and subtotals. The combined format then shows grand total and payment allocation. Separate prints remain available on request.');

h('9. Permissions, operating controls, and day close');
bullet('Access is configurable per user, outlet, module, action, bar section, counter, report, discount, void, stock operation, approval, and price change. Roles are templates only.');
bullet('Suggested templates: Waiter, Cashier, Kitchen, Bartender, Storekeeper, Manager, and Admin. Final authority comes from permissions, not the template name.');
bullet('Shift opening/closing is included but configurable per outlet. Where enabled, it covers opening cash, bar opening count, payment reconciliation, closing cash, closing stock, cash difference, and stock variance review.');
bullet('Business date is configurable. A late-night cutoff can assign after-midnight sales to the prior operational day.');

h('10. Reporting and management dashboard');
table(['Report family','Included view'],[['Sales and operations','Food, Bar, combined, outlet, counter, section, table, waiter, cashier, takeaway, room charge, KOT/BOT pending, preparation time, cancellation, reprint'],['Payments and exceptions','Tender, credit, room charge, discount, void, cancellation, refund, complimentary, price override'],['Liquor purchase and store','Supplier, brand, purchase, return, central stock, transfer, counter receipt, bottle, peg, open bottle, physical count, stock variance'],['Tariff and management','Happy Hour sales/rate difference, section comparison, revenue, purchase versus sales, consumption and movement, consolidated multi-outlet dashboard']],[165,345]);

h('11. Responsive POS user experience');
call('Visual direction: a premium dark, touch-first POS inspired by the approved reference - dark navy/slate workspace, product-image tiles, large colored category keys, persistent order panel, and highly visible operational actions.');
table(['Screen','Desktop/tablet','Mobile/small screen'],[['Service Hub','Large cards: Table Dining, Counter/Bar Tab, Takeaway, Room Charge; active tables/tabs and alerts','Stacked service cards and alert summary'],['Ordering','Tabs: Food, Local, Executive, Premium; product grid; persistent order panel; KOT/BOT send','Focused product grid; collapsible order sheet'],['Floor plan','Configurable areas/tables: available, reserved, seated, ordered, ready, bill requested, payment pending','Compact list/map toggle'],['Back office','Stock, production, purchase, reports, configuration in dense light information screens','Read/approve/action-oriented compact screens']],[110,265,135]);
bullet('Product photos are optional. If no image exists, use a readable category-colored text tile. Product availability is stock-driven for Bar and manually controlled for Food.');

pg();
h('12. First-release boundary and rollout');
table(['First release','Later/secondary priority','Out of scope'],[['Staff-operated responsive POS; Food and Bar linked sales; KOT/BOT; Local/Executive/Premium; real-time bar stock; purchases/transfers/counts; Happy Hour; payments; room charge; credit; reservations; reports; multi-outlet','Food recipe/BOM automation and advanced production conversion. Manual daily food consumption is available first.','Online ordering, QR self-order, delivery marketplaces']],[230,170,110]);
call('Go-live acceptance: staff complete table, counter tab, takeaway and room-charge scenarios; KOT/BOT route correctly; Food and Bar totals/taxes remain separate on a combined bill; payment allocations reconcile; Bar physical count variance is explainable; printers, permissions, document series, and section-wise reporting pass pilot-outlet validation.');

footer();d.end();d.on('end',()=>console.log(out));
