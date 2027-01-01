/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Course, Order } from '../types';

export type OrderRevenueGroup = 'course' | 'app';

/**
 * Chuẩn hóa chuỗi ngày về dạng YYYY-MM-DD theo múi giờ địa phương.
 * Hỗ trợ DD/MM/YYYY, ISO UTC (có T hoặc Z) và YYYY-MM-DD.
 */
export function toLocalDateStr(dateStr: any): string {
  if (!dateStr) return '';
  const str = String(dateStr).trim();
  if (!str) return '';

  // Format 1: DD/MM/YYYY or DD/MM/YYYY HH:mm:ss
  if (str.includes('/')) {
    const parts = str.split(' ')[0].split('/');
    if (parts.length === 3) {
      const day = parts[0].padStart(2, '0');
      const month = parts[1].padStart(2, '0');
      const year = parts[2];
      if (year.length === 4) {
        return `${year}-${month}-${day}`;
      }
    }
  }

  // Format 2: ISO datetime (contains 'T' or ends with 'Z')
  if (str.includes('T') || str.endsWith('Z')) {
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
  }

  // Format 3: YYYY-MM-DD
  if (str.includes('-')) {
    const plainDate = str.split(' ')[0];
    const parts = plainDate.split('-');
    if (parts.length === 3 && parts[0].length === 4) {
      const year = parts[0];
      const month = parts[1].padStart(2, '0');
      const day = parts[2].padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
  }

  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  return '';
}

/**
 * Xác định nhóm doanh thu của đơn hàng:
 * - 'app': APP và sản phẩm số
 * - 'course': Khóa học AI và công nghệ (mặc định)
 */
export function getOrderRevenueGroup(
  order: Pick<Order, 'productId' | 'productName' | 'revenueGroup'>,
  courses: Course[] = []
): OrderRevenueGroup {
  if (order.revenueGroup === 'app' || order.revenueGroup === 'course') {
    return order.revenueGroup;
  }

  const matchedCourse = courses.find(
    c =>
      c.id === order.productId ||
      (c.title && order.productName && c.title.toLowerCase() === order.productName.toLowerCase())
  );
  if (matchedCourse?.category === 'app' || matchedCourse?.category === 'course') {
    return matchedCourse.category;
  }

  const name = (order.productName || '').toLowerCase();
  if (/(\bapp\b|ứng dụng|phan mem|phần mềm|sản phẩm số|san pham so|digital product)/i.test(name)) {
    return 'app';
  }

  return 'course';
}

/**
 * Định dạng tiền tệ Việt Nam chuẩn (ví dụ: 1.300.000.000 đ).
 */
export function formatVNDCurrency(value: number): string {
  const num = Number.isFinite(value) ? Math.round(value) : 0;
  return `${new Intl.NumberFormat('vi-VN').format(num)} đ`;
}
