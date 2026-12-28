import { redirect } from 'next/navigation';

// Tab cũ đã bỏ: ai mở link cũ sẽ được đưa sang Theo dõi tiến độ
export default function Page() {
  redirect('/tien-do');
}
