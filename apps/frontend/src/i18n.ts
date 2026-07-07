import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

interface TranslationResource {
  [key: string]: string;
}

interface Resources {
  [lang: string]: {
    translation: TranslationResource;
  };
}

const resources: Resources = {
  en: {
    translation: {
      // Header & Navigation
      "app_title": "XỔ SỐ ANALYTICS",
      "app_subtitle": "Premium Traditional Lottery Pattern Analysis Vietnam",
      "tab_overview": "Overview",
      "tab_frequencies": "Frequencies",
      "tab_headtail": "Head & Tail",
      "tab_logan": "Lô Gan (Gaps)",
      "tab_kepsum": "Kép & Sums",
      "tab_history": "Drawing History",

      // Sidebar Filters
      "filter_controls": "Filter controls",
      "label_region": "Region",
      "option_all_regions": "All Regions",
      "option_northern": "Northern (XSMB)",
      "option_southern": "Southern (XSMN)",
      "option_central": "Central (XSMT)",
      "label_province": "Province",
      "option_all_provinces": "All Provinces",
      "label_from_date": "From Date",
      "label_to_date": "To Date",
      "btn_reset_filters": "Reset Filters",

      // Sidebar Crawler
      "crawler_engine": "Crawler Engine",
      "label_select_region": "Select Region",
      "option_all_regions_crawl": "All Regions (XSMB/XSMN/XSMT)",
      "option_northern_crawl": "Northern (XSMB)",
      "option_southern_crawl": "Southern (XSMN)",
      "option_central_crawl": "Central (XSMT)",
      "label_depth_range": "Depth Range",
      "option_depth_30": "Past 30 Days (Fast)",
      "option_depth_100": "Past 100 Days (Default)",
      "option_depth_180": "Past 6 Months",
      "option_depth_365": "Past 1 Year (Deep)",
      "label_override_cache": "Override Local Cache",
      "btn_crawl_db": "Crawl Database",
      "btn_crawling": "Crawling Data...",

      // General / Loaders
      "loader_analyzing": "Analyzing lottery patterns in database...",
      "no_data_title": "No Lottery Data Available",
      "no_data_desc": "Use the <1>Crawler Engine</1> on the sidebar to fetch results from the past 100 days to begin analysis.",

      // Stats overview
      "stat_total_drawings": "Total Drawings",
      "stat_numbers_scanned": "Numbers Scanned",
      "stat_hottest_number": "Hottest Number",
      "stat_coldest_gap": "Coldest Gap",

      // Overview Tab
      "overview_extremes": "Frequency Extremes",
      "overview_top_hot": "🔥 Top 5 Hottest Numbers",
      "overview_top_cold": "❄️ Top 5 Coldest Numbers",
      "overview_apps": "apps",
      "overview_chart_title": "Hottest 25 Numbers Distribution",

      // Frequencies Tab
      "freq_heatmap_title": "10x10 Frequency Heatmap (00-99)",
      "freq_heatmap_desc": "Darker blue indicates higher frequency of appearances.",
      "freq_double_kép_border": "Gold border = Double (Kép)",
      "freq_rankings_title": "Full Probability Rankings (00-99)",
      "table_rank": "Rank",
      "table_number": "Number",
      "table_appearances": "Appearances",
      "table_occurrence_pct": "Occurrence %",
      "table_current_gap": "Current Gap",
      "table_double": "Double (Kép)",
      "table_digit_sum": "Digit Sum",
      "val_times": "times",
      "val_draws_ago": "draws ago",
      "val_yes": "Kép",
      "val_no": "No",

      // Head & Tail Tab
      "head_distribution_title": "Head (Tens Digit) Distributions",
      "tail_distribution_title": "Tail (Units Digit) Distributions",
      "table_head_digit": "Head Digit",
      "table_tail_digit": "Tail Digit",
      "table_count": "Count",
      "table_distribution_pct": "Distribution %",

      // Lô Gan Tab
      "logan_title": "Lô Gan Analysis (Cold numbers / Inactive streak)",
      "logan_desc": "Identifies numbers with the longest streak since their last drawing appearance.",
      "logan_ordered": "Ordered by consecutive missing drawings",
      "table_missing_period": "Missing Period",
      "table_apps_rate": "Appearances Rate",
      "table_total_apps": "Total Apps",
      "table_status_level": "Status Level",
      "status_normal": "Normal",
      "status_cooling": "Cooling",
      "status_cold": "Cold Gan",
      "status_extreme_cold": "Extreme Cold",

      // Kép & Sums Tab
      "kep_title": "Double Numbers (Lô Kép)",
      "sum_title": "Digit Sum (Tổng đề) Modulo-10 Frequency",
      "table_total_digit_sum": "Tổng đề (Modulo-10)",
      "table_match_numbers": "Example Numbers",

      // Drawing History Tab
      "history_title": "Raw Drawing Results Log",
      "history_desc": "Browse the latest individual drawing cards in chronological order.",
      "history_showing": "Showing {{start}} - {{end}} of {{total}} results",
      "btn_prev": "Previous",
      "btn_next": "Next",
      "history_n_a": "N/A",

      // Footer
      "footer_text": "© 2026 Vietnam Traditional Lottery Pattern Analyzer. Built with React & Tailwind CSS."
    }
  },
  vi: {
    translation: {
      // Header & Navigation
      "app_title": "PHÂN TÍCH XỔ SỐ",
      "app_subtitle": "Hệ thống thống kê phân tích quy luật xổ số Việt Nam",
      "tab_overview": "Tổng Quan",
      "tab_frequencies": "Tần Suất",
      "tab_headtail": "Đầu & Đuôi",
      "tab_logan": "Lô Gan",
      "tab_kepsum": "Số Kép & Tổng",
      "tab_history": "Lịch Sử Quay",

      // Sidebar Filters
      "filter_controls": "Bộ lọc dữ liệu",
      "label_region": "Vùng Miền",
      "option_all_regions": "Tất Cả Miền",
      "option_northern": "Miền Bắc (XSMB)",
      "option_southern": "Miền Nam (XSMN)",
      "option_central": "Miền Trung (XSMT)",
      "label_province": "Tỉnh Thành",
      "option_all_provinces": "Tất Cả Tỉnh",
      "label_from_date": "Từ Ngày",
      "label_to_date": "Đến Ngày",
      "btn_reset_filters": "Đặt Lại Bộ Lọc",

      // Sidebar Crawler
      "crawler_engine": "Cập Nhật Dữ Liệu",
      "label_select_region": "Chọn Vùng Miền",
      "option_all_regions_crawl": "Tất Cả Các Miền (XSMB/MN/MT)",
      "option_northern_crawl": "Miền Bắc (XSMB)",
      "option_southern_crawl": "Miền Nam (XSMN)",
      "option_central_crawl": "Miền Trung (XSMT)",
      "label_depth_range": "Số Ngày Quét",
      "option_depth_30": "30 Ngày Qua (Nhanh)",
      "option_depth_100": "100 Ngày Qua (Mặc Định)",
      "option_depth_180": "6 Tháng Qua",
      "option_depth_365": "1 Năm Qua (Chi Tiết)",
      "label_override_cache": "Ghi Đè Bộ Nhớ Đệm Cache",
      "btn_crawl_db": "Tải Dữ Liệu",
      "btn_crawling": "Đang Tải Dữ Liệu...",

      // General / Loaders
      "loader_analyzing": "Đang phân tích các quy luật xổ số trong cơ sở dữ liệu...",
      "no_data_title": "Không Có Dữ Liệu Xổ Số",
      "no_data_desc": "Sử dụng công cụ <1>Cập Nhật Dữ Liệu</1> ở thanh bên để tải kết quả trong 100 ngày qua để bắt đầu phân tích.",

      // Stats overview
      "stat_total_drawings": "Tổng Số Kỳ Quay",
      "stat_numbers_scanned": "Số Đuôi Đã Quét",
      "stat_hottest_number": "Lô Về Nhiều Nhất",
      "stat_coldest_gap": "Lô Gan Nhất",

      // Overview Tab
      "overview_extremes": "Lô Về Cực Đại / Cực Tiểu",
      "overview_top_hot": "🔥 Top 5 Lô Về Nhiều Nhất",
      "overview_top_cold": "❄️ Top 5 Lô Về Ít Nhất",
      "overview_apps": "lần",
      "overview_chart_title": "Phân Phối Tần Suất 25 Lô Hàng Đầu",

      // Frequencies Tab
      "freq_heatmap_title": "Bảng Tần Suất Heatmap 10x10 (00-99)",
      "freq_heatmap_desc": "Màu xanh đậm hơn thể hiện tần suất xuất hiện cao hơn.",
      "freq_double_kép_border": "Viền Vàng = Số Kép (00, 11, ...)",
      "freq_rankings_title": "Bảng Xếp Hạng Xác Suất Đầy Đủ (00-99)",
      "table_rank": "Hạng",
      "table_number": "Con Số",
      "table_appearances": "Số Lần Về",
      "table_occurrence_pct": "Tỷ Lệ Về %",
      "table_current_gap": "Số Kỳ Gan",
      "table_double": "Số Kép",
      "table_digit_sum": "Tổng Đề",
      "val_times": "lần",
      "val_draws_ago": "kỳ trước",
      "val_yes": "Kép",
      "val_no": "Không",

      // Head & Tail Tab
      "head_distribution_title": "Phân Phối Đầu Số (Hàng Chục)",
      "tail_distribution_title": "Phân Phối Đuôi Số (Hàng Đơn Vị)",
      "table_head_digit": "Đầu Số",
      "table_tail_digit": "Đuôi Số",
      "table_count": "Số Lần Về",
      "table_distribution_pct": "Tỷ Lệ Phân Phối %",

      // Lô Gan Tab
      "logan_title": "Phân Tích Lô Gan (Các số lâu chưa về)",
      "logan_desc": "Xác định các cặp số có số kỳ vắng mặt liên tiếp dài nhất từ lần xuất hiện cuối cùng.",
      "logan_ordered": "Sắp xếp theo số kỳ chưa xuất hiện",
      "table_missing_period": "Kỳ Chưa Về",
      "table_apps_rate": "Tần Suất Trung Bình",
      "table_total_apps": "Tổng Số Lần Về",
      "table_status_level": "Trạng Thái Gan",
      "status_normal": "Bình Thường",
      "status_cooling": "Bắt Đầu Gan",
      "status_cold": "Lô Gan Cực Hạn",
      "status_extreme_cold": "Lô Khan Đặc Biệt",

      // Kép & Sums Tab
      "kep_title": "Các Số Kép (Lô Kép)",
      "sum_title": "Tần Suất Tổng Đề (Hàng Chục + Hàng Đơn Vị) Modulo-10",
      "table_total_digit_sum": "Tổng Đề",
      "table_match_numbers": "Cặp Số Minh Họa",

      // Drawing History Tab
      "history_title": "Nhật Ký Kết Quả Chi Tiết",
      "history_desc": "Xem kết quả quay thưởng của từng tỉnh thành theo thứ tự thời gian gần nhất.",
      "history_showing": "Đang hiển thị {{start}} - {{end}} trong tổng số {{total}} kết quả",
      "btn_prev": "Trang Trước",
      "btn_next": "Trang Sau",
      "history_n_a": "Không có",

      // Footer
      "footer_text": "© 2026 Hệ thống phân tích tần suất xổ số truyền thống Việt Nam. Phát triển bằng React & Tailwind CSS."
    }
  }
};

const savedLang = localStorage.getItem('vietnam-lottery-lang') || 'vi';

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: savedLang,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;
