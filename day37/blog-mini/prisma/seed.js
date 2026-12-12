require('dotenv/config');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  // Xóa dữ liệu cũ theo đúng thứ tự khóa ngoại: Post -> Author -> Category
  await prisma.post.deleteMany();
  await prisma.author.deleteMany();
  await prisma.category.deleteMany();

  // Tạo 4 category bằng createMany
  await prisma.category.createMany({
    data: [
      { name: 'Node.js', slug: 'nodejs' },
      { name: 'Database', slug: 'database' },
      { name: 'Frontend', slug: 'frontend' },
      { name: 'DevOps', slug: 'devops' },
    ],
  });

  const categories = await prisma.category.findMany();
  const catMap = Object.fromEntries(categories.map((c) => [c.slug, c.id]));

  // Tạo 3 author kèm bài viết bằng nested create (tổng 22 bài viết)
  await prisma.author.create({
    data: {
      name: 'Nguyễn Minh Tuấn',
      email: 'tuan.nguyen@blogmini.vn',
      bio: 'Kỹ sư Backend chuyên sâu về Node.js, Express, Prisma và tối ưu cơ sở dữ liệu MySQL.',
      posts: {
        create: [
          {
            title: 'Làm chủ Prisma ORM cùng MySQL trong dự án Express thực tế',
            content:
              'Hướng dẫn từng bước kết nối Prisma với MySQL cho ứng dụng Express hiện đại. Bài viết giải thích cách thiết kế schema, chạy migrate an toàn và tránh lỗi kết nối phổ biến khi triển khai production.',
            published: true,
            views: 145,
            categoryId: catMap.nodejs,
          },
          {
            title: 'Tối ưu truy vấn MySQL bằng Index và câu lệnh EXPLAIN',
            content:
              'Khi bảng dữ liệu tăng lên hàng triệu dòng, câu lệnh SELECT thiếu index sẽ làm chậm toàn bộ hệ thống. Hãy cùng tìm hiểu cách đọc kế hoạch thực thi EXPLAIN trong MySQL để chọn đúng loại index phù hợp.',
            published: true,
            views: 230,
            categoryId: catMap.database,
          },
          {
            title: 'Tìm kiếm toàn văn với Full Text Search trong Prisma và MySQL',
            content:
              'Thay vì dùng LIKE phần trăm gây quét toàn bảng, Full Text Index trên MySQL kết hợp toán tử search của Prisma giúp tìm kiếm bài viết nhanh gấp nhiều lần và hỗ trợ sắp xếp theo độ liên quan.',
            published: true,
            views: 198,
            categoryId: catMap.database,
          },
          {
            title: 'Xây dựng REST API chuẩn chỉnh với Express và middleware xử lý lỗi',
            content:
              'Trong Express, việc gom toàn bộ lỗi từ controller và Prisma về một middleware tập trung giúp mã nguồn gọn gàng hơn rất nhiều. Bạn sẽ không phải lặp lại try catch ở mọi hàm xử lý nữa.',
            published: true,
            views: 112,
            categoryId: catMap.nodejs,
          },
          {
            title: 'Triển khai ứng dụng Express kết hợp Prisma và Docker Compose',
            content:
              'Docker giúp đóng gói môi trường Node.js và MySQL đồng nhất giữa máy cá nhân và máy chủ. Chỉ với một file compose, bạn có thể khởi chạy Prisma migrate, seed dữ liệu và API Express tự động.',
            published: true,
            views: 176,
            categoryId: catMap.devops,
          },
          {
            title: 'Quản lý Migration an toàn với Prisma trong môi trường nhóm',
            content:
              'Khi nhiều lập trình viên cùng chỉnh sửa schema Prisma, xung đột migration rất dễ xảy ra. Bài viết chia sẻ quy trình review file SQL sinh ra bởi Prisma và kiểm tra index trên MySQL trước khi merge.',
            published: false,
            views: 42,
            categoryId: catMap.database,
          },
          {
            title: 'Bảo mật API Express: Validate dữ liệu đầu vào và phòng chống SQL Injection',
            content:
              'Luôn kiểm tra dữ liệu người dùng gửi lên trước khi đưa vào Prisma hoặc câu truy vấn raw. Với queryRaw trong Prisma, sử dụng tagged template là cách hiệu quả để ngăn chặn SQL Injection trên MySQL.',
            published: true,
            views: 164,
            categoryId: catMap.nodejs,
          },
          {
            title: 'So sánh hiệu năng Full Text Index và toán tử LIKE trong MySQL',
            content:
              'Nhiều lập trình viên mới thường dùng contains trong Prisma khiến MySQL phải chạy LIKE hai đầu. Thực nghiệm thực tế cho thấy index toàn văn cho tốc độ vượt trội hơn hẳn khi dữ liệu lớn.',
            published: true,
            views: 210,
            categoryId: catMap.database,
          },
        ],
      },
    },
  });

  await prisma.author.create({
    data: {
      name: 'Trần Thảo Vy',
      email: 'vy.tran@blogmini.vn',
      bio: 'Fullstack Developer yêu thích React, TypeScript, Express và kiến trúc phần mềm sạch.',
      posts: {
        create: [
          {
            title: 'Kết hợp React Frontend với Backend Express và Prisma cực nhanh',
            content:
              'Xây dựng ứng dụng fullstack hoàn chỉnh bằng cách tách riêng giao diện React và API Express. Phần backend sử dụng Prisma làm lớp truy xuất dữ liệu giúp định nghĩa kiểu rõ ràng và dễ bảo trì.',
            published: true,
            views: 189,
            categoryId: catMap.frontend,
          },
          {
            title: 'Quản lý trạng thái tìm kiếm React khi gọi API Full Text Search',
            content:
              'Khi người dùng gõ từ khóa tìm kiếm trên giao diện React, kỹ thuật debounce giúp giảm số lần gọi API Express. Nhờ đó cơ sở dữ liệu MySQL không bị quá tải bởi các truy vấn liên tiếp.',
            published: true,
            views: 134,
            categoryId: catMap.frontend,
          },
          {
            title: 'Hiểu rõ cơ chế hoạt động của InnoDB Full Text Index trong MySQL',
            content:
              'InnoDB chia nhỏ văn bản thành các token theo kích thước tối thiểu ba ký tự và bỏ qua stopword tiếng Anh. Nắm vững nguyên lý này giúp bạn tránh bất ngờ khi kết quả tìm kiếm không như mong đợi.',
            published: true,
            views: 156,
            categoryId: catMap.database,
          },
          {
            title: 'Tạo cấu trúc thư mục chuẩn cho dự án Express theo mô hình Layer',
            content:
              'Tách biệt route, controller và service trong Express giúp mã nguồn dễ kiểm thử và mở rộng. Toàn bộ lệnh gọi Prisma nên nằm gọn trong tầng service để controller chỉ tập trung vào HTTP.',
            published: true,
            views: 95,
            categoryId: catMap.nodejs,
          },
          {
            title: 'Tối ưu bundle React cho ứng dụng web hiện đại',
            content:
              'Chia nhỏ mã nguồn bằng lazy loading và tối ưu hình ảnh giúp ứng dụng React tải nhanh hơn đáng kể trên mạng di động. Đây là bước quan trọng trước khi đóng gói frontend vào container.',
            published: true,
            views: 87,
            categoryId: catMap.frontend,
          },
          {
            title: 'Xử lý phân trang và sắp xếp bài viết bằng Prisma trên MySQL',
            content:
              'Kết hợp skip, take và orderBy trong Prisma giúp bạn tạo danh sách bài viết mượt mà. Đừng quên đánh index cho cột createdAt trên MySQL để thao tác sắp xếp bài mới nhất luôn đạt hiệu năng cao.',
            published: false,
            views: 31,
            categoryId: catMap.nodejs,
          },
          {
            title: 'Đồng bộ dữ liệu form React với API Express bằng Fetch và Zod',
            content:
              'Kiểm tra tính hợp lệ dữ liệu ở cả React lẫn Express giúp trải nghiệm người dùng tốt hơn và bảo vệ hệ thống khỏi dữ liệu sai định dạng. Các thông báo lỗi chuẩn JSON giúp frontend hiển thị nhất quán.',
            published: true,
            views: 120,
            categoryId: catMap.frontend,
          },
        ],
      },
    },
  });

  await prisma.author.create({
    data: {
      name: 'Lê Hoàng Nam',
      email: 'nam.le@blogmini.vn',
      bio: 'DevOps & Database Engineer chuyên về Docker, CI/CD và vận hành hệ thống MySQL.',
      posts: {
        create: [
          {
            title: 'Chạy MySQL 8 với Docker và cấu hình utf8mb4 cho tiếng Việt',
            content:
              'Để tìm kiếm tiếng Việt có dấu ổn định trên MySQL, cần thiết lập charset utf8mb4 và collation utf8mb4_unicode_ci ngay khi khởi tạo container Docker. Điều này đảm bảo hỗ trợ đầy đủ dấu thanh và ký tự đặc biệt.',
            published: true,
            views: 265,
            categoryId: catMap.devops,
          },
          {
            title: 'Viết Dockerfile tối ưu cho ứng dụng Node.js Express và Prisma',
            content:
              'Sử dụng multi-stage build trong Docker giúp giảm dung lượng image Express xuống còn vài chục megabyte. Lưu ý copy thư mục prisma và chạy prisma generate trước khi khởi động server.',
            published: true,
            views: 173,
            categoryId: catMap.devops,
          },
          {
            title: 'Giám sát sức khỏe hệ thống với endpoint Health Check trong Express',
            content:
              'Mọi dịch vụ backend chạy trong Docker hoặc Kubernetes đều cần endpoint kiểm tra sức khỏe. Với Prisma, một câu SELECT 1 đơn giản qua queryRaw đủ để xác nhận kết nối MySQL đang hoạt động bình thường.',
            published: true,
            views: 141,
            categoryId: catMap.devops,
          },
          {
            title: 'Sao lưu và phục hồi dữ liệu MySQL trong container Docker',
            content:
              'Sử dụng volume bền vững kết hợp mysqldump định kỳ giúp bảo vệ dữ liệu blog khỏi sự cố mất mát. Trước khi chạy lại lệnh seed hoặc migrate lớn, luôn tạo một bản sao lưu an toàn.',
            published: true,
            views: 108,
            categoryId: catMap.devops,
          },
          {
            title: 'Tích hợp Docker cho dự án Fullstack React, Express và Prisma',
            content:
              'Một file docker-compose hoàn chỉnh có thể điều phối cả container React, API Express, và cơ sở dữ liệu MySQL giao tiếp qua mạng nội bộ. Nhờ vậy thành viên mới chỉ mất vài phút để dựng môi trường.',
            published: true,
            views: 192,
            categoryId: catMap.devops,
          },
          {
            title: 'Tìm hiểu Composite Index và thứ tự cột trong MySQL',
            content:
              'Không phải cứ tạo nhiều index là truy vấn MySQL sẽ nhanh hơn. Hiểu nguyên tắc tiền tố trái nhất của composite index giúp giảm dung lượng lưu trữ và tăng tốc cả lệnh ghi lẫn lệnh đọc.',
            published: true,
            views: 158,
            categoryId: catMap.database,
          },
          {
            title: 'Cấu hình biến môi trường an toàn cho React, Express và Prisma',
            content:
              'Tuyệt đối không commit file env chứa mật khẩu MySQL lên kho mã nguồn Git. Hãy cung cấp file env mẫu và nạp cấu hình bằng dotenv cho Express hoặc truyền biến môi trường trực tiếp qua Docker.',
            published: false,
            views: 64,
            categoryId: catMap.nodejs,
          },
        ],
      },
    },
  });

  const [authorCount, categoryCount, postCount] = await Promise.all([
    prisma.author.count(),
    prisma.category.count(),
    prisma.post.count(),
  ]);

  console.log(
    `Seed thành công: ${authorCount} authors, ${categoryCount} categories, ${postCount} posts.`
  );
}

main()
  .catch((err) => {
    console.error('Lỗi khi chạy seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
