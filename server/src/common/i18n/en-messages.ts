// English versions of the server's Vietnamese error messages.
// The code keeps throwing Vietnamese text (the default language of the shop);
// HttpExceptionFilter swaps it for the English text when the client asks for English.
// A message missing here is simply sent in Vietnamese, so forgetting one never breaks anything.

// Messages that never change: Vietnamese text -> English text
export const EN_MESSAGES: Record<string, string> = {
  // Auth and permissions
  'Bạn cần đăng nhập': 'Please log in',
  'Bạn không có quyền thực hiện thao tác này':
    'You do not have permission to do this',
  'Phiên đăng nhập không hợp lệ hoặc đã hết hạn':
    'Your session is invalid or has expired',
  'Email hoặc mật khẩu không đúng': 'Incorrect email or password',
  'Email đã được đăng ký': 'This email is already registered',
  'Tài khoản không còn hoạt động': 'This account is no longer active',
  'Tài khoản đã bị khoá': 'This account has been locked',

  // Database
  'Dữ liệu không hợp lệ': 'Invalid data',
  'Dữ liệu liên quan không tồn tại': 'Related data does not exist',
  'Dữ liệu đã tồn tại': 'This data already exists',
  'Không thể xoá vì dữ liệu đang được sử dụng':
    'Cannot delete: this data is still in use',
  'Lỗi cơ sở dữ liệu': 'Database error',

  // Uploads
  'Chỉ nhận ảnh JPG, PNG hoặc WebP': 'Only JPG, PNG or WebP images are allowed',
  'Ảnh tối đa 2MB': 'Images can be at most 2MB',
  'Chưa chọn file ảnh': 'No image file was selected',
  'Đường dẫn ảnh tối đa 500 ký tự': 'Image path is at most 500 characters',

  // Account fields
  'Email không hợp lệ': 'Invalid email',
  'Email tối đa 255 ký tự': 'Email is at most 255 characters',
  'Họ tên không được để trống': 'Full name is required',
  'Họ tên phải là chuỗi': 'Full name must be text',
  'Họ tên tối đa 100 ký tự': 'Full name is at most 100 characters',
  'Mật khẩu không được để trống': 'Password is required',
  'Mật khẩu phải có cả chữ và số': 'Password must contain letters and numbers',
  'Mật khẩu phải là chuỗi': 'Password must be text',
  'Mật khẩu tối thiểu 8 ký tự': 'Password must be at least 8 characters',
  'Mật khẩu tối đa 100 ký tự': 'Password is at most 100 characters',
  'Số điện thoại phải gồm 10 số, bắt đầu bằng 0':
    'Phone number must have 10 digits and start with 0',

  // Cart and orders
  'Chỉ huỷ được đơn hàng đang chờ xác nhận':
    'Only orders waiting for confirmation can be cancelled',
  'Giỏ hàng đang trống': 'Your cart is empty',
  'Ghi chú phải là chuỗi': 'Note must be text',
  'Ghi chú tối đa 500 ký tự': 'Note is at most 500 characters',
  'Mỗi phiên bản chỉ được xuất hiện một lần':
    'Each variant can appear only once',
  'Mỗi sản phẩm mua tối đa 10 chiếc': 'You can buy at most 10 of each product',
  'Số lượng phải là số nguyên': 'Quantity must be a whole number',
  'Số lượng tối thiểu là 1': 'Quantity must be at least 1',
  'Tên người nhận không được để trống': 'Recipient name is required',
  'Tên người nhận phải là chuỗi': 'Recipient name must be text',
  'Tên người nhận tối đa 100 ký tự': 'Recipient name is at most 100 characters',
  'Tối đa 20 dòng sản phẩm mỗi đơn': 'At most 20 product lines per order',
  'Địa chỉ không được để trống': 'Address is required',
  'Địa chỉ phải là chuỗi': 'Address must be text',
  'Địa chỉ tối đa 500 ký tự': 'Address is at most 500 characters',
  'variantId không hợp lệ': 'variantId is invalid',
  'variantId phải là số nguyên': 'variantId must be an integer',

  // Address book
  'Mỗi tài khoản lưu tối đa 5 địa chỉ': 'You can save at most 5 addresses',
  'Tên người nhận tối thiểu 2 ký tự':
    'Recipient name must be at least 2 characters',
  'Địa chỉ tối thiểu 10 ký tự': 'Address must be at least 10 characters',
  'isDefault phải là true hoặc false': 'isDefault must be true or false',

  // Catalog
  'Dung lượng tối đa 50 ký tự': 'Storage is at most 50 characters',
  'Giá khuyến mãi phải là số nguyên (VND)':
    'Sale price must be a whole number (VND)',
  'Giá khuyến mãi tối thiểu 1.000đ': 'Sale price must be at least 1,000đ',
  'Giá khuyến mãi không được lớn hơn giá gốc':
    'Sale price cannot be higher than the regular price',
  'Giá phải là số nguyên (VND)': 'Price must be a whole number (VND)',
  'Giá tối thiểu 1.000đ': 'Price must be at least 1,000đ',
  'Màu tối đa 50 ký tự': 'Color is at most 50 characters',
  'Mô tả ngắn tối đa 500 ký tự': 'Short description is at most 500 characters',
  'Mô tả phải là chuỗi': 'Description must be text',
  'SKU chỉ gồm chữ in hoa, số và dấu gạch ngang':
    'SKU may only contain uppercase letters, numbers and hyphens',
  'SKU tối đa 50 ký tự': 'SKU is at most 50 characters',
  'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang':
    'Slug may only contain lowercase letters, numbers and hyphens',
  'Slug tối đa 120 ký tự': 'Slug is at most 120 characters',
  'Slug tối đa 220 ký tự': 'Slug is at most 220 characters',
  'Sản phẩm cần ít nhất một phiên bản': 'A product needs at least one variant',
  'Tồn kho không được âm': 'Stock cannot be negative',
  'Tồn kho phải là số nguyên': 'Stock must be a whole number',
  'Tên danh mục không được để trống': 'Category name is required',
  'Tên danh mục phải là chuỗi': 'Category name must be text',
  'Tên danh mục tối đa 100 ký tự': 'Category name is at most 100 characters',
  'Tên hãng không được để trống': 'Brand name is required',
  'Tên hãng phải là chuỗi': 'Brand name must be text',
  'Tên hãng tối đa 100 ký tự': 'Brand name is at most 100 characters',
  'Tên phiên bản không được để trống': 'Variant name is required',
  'Tên phiên bản phải là chuỗi': 'Variant name must be text',
  'Tên phiên bản tối đa 150 ký tự': 'Variant name is at most 150 characters',
  'Tên sản phẩm không được để trống': 'Product name is required',
  'Tên sản phẩm phải là chuỗi': 'Product name must be text',
  'Tên sản phẩm tối đa 200 ký tự': 'Product name is at most 200 characters',
  'Từ khoá tìm kiếm tối đa 100 ký tự':
    'Search keyword is at most 100 characters',
  'brand phải là slug hợp lệ, ví dụ apple':
    'brand must be a valid slug, e.g. apple',
  'brandId phải là số nguyên': 'brandId must be an integer',
  'category phải là slug hợp lệ, ví dụ laptop':
    'category must be a valid slug, e.g. laptop',
  'categoryId phải là số nguyên': 'categoryId must be an integer',
  'featured phải là true hoặc false': 'featured must be true or false',
  'isFeatured phải là true hoặc false': 'isFeatured must be true or false',
  'logoUrl phải là một địa chỉ URL hợp lệ': 'logoUrl must be a valid URL',
  'logoUrl tối đa 500 ký tự': 'logoUrl is at most 500 characters',
  'maxPrice không được âm': 'maxPrice cannot be negative',
  'maxPrice phải là số nguyên': 'maxPrice must be an integer',
  'minPrice không được âm': 'minPrice cannot be negative',
  'minPrice phải là số nguyên': 'minPrice must be an integer',
  'q phải là chuỗi': 'q must be text',
  'specs phải là một object': 'specs must be an object',
  'sortOrder không được âm': 'sortOrder cannot be negative',
  'sortOrder phải là số nguyên': 'sortOrder must be an integer',

  // Banners
  'Tiêu đề không được để trống': 'Title is required',
  'Tiêu đề phải là chuỗi': 'Title must be text',
  'Tiêu đề tối đa 150 ký tự': 'Title is at most 150 characters',
  'Tiêu đề tiếng Anh phải là chuỗi': 'English title must be text',
  'Tiêu đề tiếng Anh tối đa 150 ký tự':
    'English title is at most 150 characters',
  'Mô tả tối đa 300 ký tự': 'Description is at most 300 characters',
  'Mô tả tiếng Anh phải là chuỗi': 'English description must be text',
  'Mô tả tiếng Anh tối đa 300 ký tự':
    'English description is at most 300 characters',
  'Chữ trên nút phải là chuỗi': 'Button text must be text',
  'Chữ trên nút tối đa 50 ký tự': 'Button text is at most 50 characters',
  'Chữ trên nút (tiếng Anh) phải là chuỗi': 'English button text must be text',
  'Chữ trên nút (tiếng Anh) tối đa 50 ký tự':
    'English button text is at most 50 characters',
  'Ảnh banner không hợp lệ':
    'Banner image must be an http(s) URL or a /uploads or /images path',
  'Liên kết phải bắt đầu bằng / hoặc http(s)://':
    'Link must start with / or http(s)://',
  'Liên kết tối đa 500 ký tự': 'Link is at most 500 characters',
  'Ngày bắt đầu không hợp lệ': 'Invalid start date',
  'Ngày kết thúc không hợp lệ': 'Invalid end date',
  'Ngày kết thúc phải sau ngày bắt đầu':
    'The end date must be after the start date',
  'Thứ tự không được âm': 'Order cannot be negative',
  'Thứ tự phải là số nguyên': 'Order must be a whole number',
  'showText phải là true hoặc false': 'showText must be true or false',
  'isActive phải là true hoặc false': 'isActive must be true or false',

  // Paging and reports
  'Khoảng thời gian tối đa 1 năm': 'The date range can be at most 1 year',
  'from phải có dạng YYYY-MM-DD': 'from must look like YYYY-MM-DD',
  'from phải trước hoặc bằng to': 'from must be before or equal to to',
  'to phải có dạng YYYY-MM-DD': 'to must look like YYYY-MM-DD',
  'limit phải là số nguyên': 'limit must be an integer',
  'limit tối thiểu là 1': 'limit must be at least 1',
  'limit tối đa là 20': 'limit must be at most 20',
  'limit tối đa là 50': 'limit must be at most 50',
  'page phải là số nguyên': 'page must be an integer',
  'page tối thiểu là 1': 'page must be at least 1',

  // Chat
  'Tin nhắn không được để trống': 'Message is required',
  'Tin nhắn phải là chuỗi': 'Message must be text',
  'Tin nhắn tối đa 500 ký tự': 'Message is at most 500 characters',
  'lang chỉ nhận: vi, en': 'lang must be one of: vi, en',
  'history phải là mảng': 'history must be an array',
  'history tối đa 12 tin nhắn': 'history has at most 12 messages',
  'role chỉ nhận: user, assistant': 'role must be one of: user, assistant',
  'text phải là chuỗi': 'text must be text',
  'text tối đa 2000 ký tự': 'text is at most 2000 characters',
  'products phải là mảng': 'products must be an array',
  'products tối đa 4 sản phẩm': 'products has at most 4 products',
  'products phải là mảng chuỗi': 'products must be an array of text',
  'products: slug quá dài': 'products: slug is too long',
  'Bạn nhắn hơi nhanh, đợi một chút rồi thử lại nhé':
    'You are sending messages too fast, please wait a moment',

  // Shop settings
  'facebookUrl phải là chuỗi': 'facebookUrl must be text',
  'messengerUrl phải là chuỗi': 'messengerUrl must be text',
  'zaloUrl phải là chuỗi': 'zaloUrl must be text',
  'Link Facebook phải bắt đầu bằng https://':
    'The Facebook link must start with https://',
  'Link Messenger phải bắt đầu bằng https://':
    'The Messenger link must start with https://',
  'Link Zalo phải bắt đầu bằng https://':
    'The Zalo link must start with https://',
  'Link tối đa 500 ký tự': 'Links are at most 500 characters',
};

// Things named in "Không tìm thấy <thing> ..." messages
const NOT_FOUND_THINGS: Record<string, string> = {
  banner: 'Banner',
  'danh mục': 'Category',
  hãng: 'Brand',
  'phiên bản': 'Variant',
  'sản phẩm': 'Product',
  'đơn hàng': 'Order',
  'địa chỉ': 'Address',
  ảnh: 'Image',
};

// Messages with a value inside (an id, a slug, a list of allowed values).
// Each pattern captures the values so the English text can reuse them.
export const EN_PATTERNS: [RegExp, (...groups: string[]) => string][] = [
  [
    /^Không tìm thấy (banner|danh mục|hãng|phiên bản|sản phẩm|đơn hàng|địa chỉ|ảnh) (.+)$/,
    (thing, rest) => `${NOT_FOUND_THINGS[thing]} ${rest} not found`,
  ],
  [/^SKU "(.+)" đã được dùng$/, (sku) => `SKU "${sku}" is already in use`],
  [/^Slug "(.+)" đã được dùng$/, (slug) => `Slug "${slug}" is already in use`],
  [/^Ngày không hợp lệ: (.+)$/, (day) => `Invalid date: ${day}`],
  [
    /^Phương thức thanh toán: (.+)$/,
    (list) => `Payment method must be one of: ${list}`,
  ],
  [/^sort chỉ nhận: (.+)$/, (list) => `sort must be one of: ${list}`],
  [/^status: (.+)$/, (list) => `status must be one of: ${list}`],
  [
    /^Phiên bản #(\d+) không còn được bán$/,
    (id) => `Variant #${id} is no longer for sale`,
  ],
  [
    /^"(.+)" chỉ còn (\d+) sản phẩm$/,
    (name, stock) => `Only ${stock} left of "${name}"`,
  ],
  [
    /^Không thể chuyển đơn từ "(.+)" sang "(.+)"$/,
    (from, to) => `Cannot move an order from "${from}" to "${to}"`,
  ],
];
