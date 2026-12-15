import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeShipmentStats,
  filterShipments,
  getNextProductCode,
  isSafeImageUrl,
  parseShipmentsCsv,
  resolveShipmentThumbnail,
  sortShipments,
  validateShipmentInput,
} from './shipmentLogic';

const SAMPLE_CSV = `ลำดับ,รหัสสินค้า,ชื่อสินค้า,imageURL,ทะเบียนรถ,สถานที่จัดส่ง (จังหวัด/เขต),ผู้จัดส่ง (พนักงานขับรถ),จำนวนสินค้า (ชิ้น/กล่อง),เวลาขึ้นสินค้า,เวลาลงสินค้า,สถานะการจัดส่ง
1,TH-LOG-001,เครื่องใช้ไฟฟ้าขนาดเล็ก (หม้อทอดไร้น้ำมัน),https://example.com/images/cargo_001.jpg,1กก 1234 กรุงเทพมหานคร,บางนา กรุงเทพมหานคร,นายสมชาย ใจดี,120,6:00,8:30,จัดส่งสำเร็จ
2,TH-LOG-002,อาหารแห้งและเครื่องปรุงรส,https://example.com/images/cargo_002.jpg,2ขข 5678 นนทบุรี,ปากเกร็ด นนทบุรี,นายวิชัย รักชาติ,350,6:15,9:00,กำลังจัดส่ง
3,TH-LOG-021,เครื่องจักรกลขนาดเล็ก,https://example.com/images/cargo_021.jpg,70-2526 เชียงใหม่,เมืองเชียงใหม่ เชียงใหม่,นายพิทักษ์ รักถิ่น,15,18:00,7:00,อยู่ระหว่างขนส่งข้ามภาค
4,TH-LOG-005,เฟอร์นิเจอร์น็อคดาวน์,https://example.com/images/cargo_005.jpg,71-3344 ชลบุรี,ศรีราชา ชลบุรี,นายณัฐวุฒิ สุขสันต์,45,7:15,11:30,รอดำเนินการ`;

test('parseShipmentsCsv parses rows and normalizes time strings', () => {
  const items = parseShipmentsCsv(SAMPLE_CSV);
  assert.equal(items.length, 4);
  assert.equal(items[0].productCode, 'TH-LOG-001');
  assert.equal(items[0].loadTime, '06:00');
  assert.equal(items[0].unloadTime, '08:30');
  assert.equal(items[0].quantity, 120);
  assert.equal(items[2].status, 'อยู่ระหว่างขนส่งข้ามภาค');
});

test('filterShipments matches Thai text, license plates, codes, and status', () => {
  const items = parseShipmentsCsv(SAMPLE_CSV);

  const byProvince = filterShipments(items, { query: 'เชียงใหม่', status: 'all' });
  assert.equal(byProvince.length, 1);
  assert.equal(byProvince[0].productCode, 'TH-LOG-021');

  const byDriver = filterShipments(items, { query: 'สมชาย', status: 'all' });
  assert.equal(byDriver.length, 1);
  assert.equal(byDriver[0].productCode, 'TH-LOG-001');

  const byStatus = filterShipments(items, { query: '', status: 'กำลังจัดส่ง' });
  assert.equal(byStatus.length, 1);
  assert.equal(byStatus[0].productCode, 'TH-LOG-002');
});

test('sortShipments sorts by quantity and sequence', () => {
  const items = parseShipmentsCsv(SAMPLE_CSV);
  const descQty = sortShipments(items, 'quantity', 'desc');
  assert.deepEqual(
    descQty.map((i) => i.quantity),
    [350, 120, 45, 15]
  );

  const ascSeq = sortShipments(descQty, 'sequence', 'asc');
  assert.deepEqual(
    ascSeq.map((i) => i.sequence),
    [1, 2, 3, 4]
  );
});

test('computeShipmentStats aggregates totals accurately', () => {
  const items = parseShipmentsCsv(SAMPLE_CSV);
  const stats = computeShipmentStats(items);
  assert.equal(stats.total, 4);
  assert.equal(stats.delivered, 1);
  assert.equal(stats.inTransit, 1);
  assert.equal(stats.crossRegion, 1);
  assert.equal(stats.pending, 1);
  assert.equal(stats.totalUnits, 530);
});

test('validateShipmentInput catches invalid inputs and XSS image URLs', () => {
  const invalid = validateShipmentInput({
    productCode: '',
    productName: '',
    imageUrl: 'javascript:alert(1)',
    licensePlate: '',
    destination: '',
    driverName: '',
    quantity: 0,
    loadTime: '25:99',
    unloadTime: 'abc',
    status: 'จัดส่งสำเร็จ',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.productCode);
  assert.ok(invalid.errors.imageUrl);
  assert.ok(invalid.errors.quantity);
  assert.ok(invalid.errors.loadTime);
  assert.ok(invalid.errors.unloadTime);

  const valid = validateShipmentInput({
    productCode: 'TH-LOG-051',
    productName: 'สินค้าทดสอบ',
    imageUrl: 'https://cdn.example.org/cargo.jpg',
    licensePlate: '1กก 9999 กรุงเทพมหานคร',
    destination: 'บางรัก กรุงเทพมหานคร',
    driverName: 'นายทดสอบ ขนส่ง',
    quantity: '50',
    loadTime: '8:05',
    unloadTime: '11:30',
    status: 'กำลังจัดส่ง',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.normalized.quantity, 50);
  assert.equal(valid.normalized.loadTime, '08:05');
});

test('isSafeImageUrl and resolveShipmentThumbnail handle example.com and unsafe schemes', () => {
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:text/html,test'), false);
  assert.equal(isSafeImageUrl('https://cdn.myhost.com/a.jpg'), true);
  assert.equal(isSafeImageUrl('/src/assets/images/test.jpg'), true);

  const thumb = resolveShipmentThumbnail(
    'https://example.com/images/cargo_001.jpg',
    'เครื่องใช้ไฟฟ้าขนาดเล็ก'
  );
  assert.ok(thumb.startsWith('/src/assets/images/cargo_electronics_boxes_'));

  const customThumb = resolveShipmentThumbnail(
    'https://cdn.mylogistics.th/photo.jpg',
    'สินค้าทั่วไป'
  );
  assert.equal(customThumb, 'https://cdn.mylogistics.th/photo.jpg');
});

test('getNextProductCode increments highest TH-LOG code', () => {
  const items = parseShipmentsCsv(SAMPLE_CSV);
  assert.equal(getNextProductCode(items), 'TH-LOG-022');
});
