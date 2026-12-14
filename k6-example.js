import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 20 }, // tăng dần lên 20 người dùng ảo
    { duration: '1m', target: 20 },  // giữ 20 người trong 1 phút
    { duration: '30s', target: 0 },  // giảm về 0
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% request phải dưới 500ms
    http_req_failed: ['rate<0.01'],   // tỉ lệ lỗi dưới 1%
  },
};

export default function () {
  const res = http.get('https://quickpizza.grafana.com');

  check(res, {
    'trạng thái là 200': (r) => r.status === 200,
  });

  sleep(1); // mỗi người dùng nghỉ 1 giây giữa các lần truy cập
}

// stages: số người dùng ảo tăng, giữ rồi giảm, mô phỏng tải thật.
// thresholds: điều kiện đạt hay trượt, k6 sẽ báo FAIL nếu vượt ngưỡng.
// check: kiểm tra từng phản hồi có đúng như mong đợi không.

