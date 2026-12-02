// TASK-011: BM dictionary — every key in user_preview.md §13.3 exactly.
// Default language BM (provisional, ISS-003). Native-speaker check pending (ISS-018).
// Never use "untung" or "profit".

export const ms: Record<string, string> = {
  // Messages
  'msg.notSaved': 'Belum disimpan. Cuba lagi.',
  'msg.saving': 'Sedang menyimpan…',
  'msg.receiptSaved': 'Resit disimpan',
  'msg.saleSaved': 'Jualan disimpan',
  'msg.deleted': 'Dipadam',
  'msg.notDeleted': 'Belum dipadam. Cuba lagi.',
  'msg.nothingToday': 'Belum rekod hari ini',
  'msg.canYouRead': 'Boleh baca?',
  'msg.noTotalCount': '{n} resit tiada jumlah, tidak dikira',
  'msg.confirmDeleteReceipt': 'Padam resit dan gambar? Tidak boleh dikembalikan.',
  'msg.possibleDuplicate': 'Mungkin sama dengan resit yang sudah disimpan',
  'msg.noMatch': 'Tiada padanan',
  'msg.noReceiptsYet': 'Belum ada resit disimpan',
  'msg.fileNotAccepted': 'Fail tidak diterima. Pilih gambar lain.',
  'msg.draftRestored': 'Butiran anda yang belum disimpan telah dipulihkan.',
  'msg.sessionExpired': 'Sila log masuk semula. Butiran anda disimpan.',
  'msg.loginWrong': 'Butiran log masuk salah',
  'msg.couldNotLoad': 'Tidak dapat dimuatkan',
  'msg.changedElsewhere': 'Rekod ini telah diubah di tempat lain. Sila semak semula.',
  'msg.discardConfirm': 'Buang butiran yang diisi?',
  'msg.declined': 'Anda belum bersetuju. Rekod sebenar tidak boleh disimpan.',
  'msg.nothingRecorded': 'Tiada rekod untuk tempoh ini',
  'msg.noDesserts': 'Belum ada pencuci mulut disimpan',
  'msg.confirmDeleteDessert': 'Padam pencuci mulut ini? Jualan lama tidak berubah.',
  'msg.confirmDeleteSale': 'Padam jualan ini?',

  // Buttons
  'btn.retry': 'Cuba lagi',
  'btn.retake': 'Ambil semula',
  'btn.continue': 'Teruskan',
  'btn.manual': 'Masuk manual',
  'btn.more': 'Lagi',
  'btn.less': 'Tutup',
  'btn.open': 'Buka',
  'btn.saveAnyway': 'Simpan juga',
  'btn.snapReceipt': 'Ambil Gambar Resit',
  'btn.findReceipt': 'Cari resit',
  'btn.sell': 'Jual',
  'btn.records': 'Rekod',
  'btn.privacy': 'Privasi',
  'btn.login': 'Log masuk',
  'btn.logout': 'Log keluar',
  'btn.tryDemo': 'Cuba demo',
  'btn.agree': 'Setuju',
  'btn.decline': 'Tidak setuju',
  'btn.save': 'Simpan',
  'btn.back': 'Kembali',
  'btn.edit': 'Edit',
  'btn.delete': 'Padam',
  'btn.add': 'Tambah',
  'btn.cancel': 'Batal',
  'btn.readNoticeAgain': 'Baca notis semula',
  'btn.addDessert': 'Tambah pencuci mulut',
  'btn.resetDemo': 'Set semula demo',
  'btn.home': 'Utama',
  'btn.confirm': 'Padam',
  'btn.search': 'Cari',

  // Labels
  'label.recent': 'Baru guna',
  'label.dailyTotal': 'Jumlah harian',
  'label.salesMinusExpenses': 'Jualan tolak perbelanjaan',
  'label.incomplete': 'Belum lengkap',
  'label.noSupplier': 'Tiada pembekal',
  'label.noTotal': 'Tiada jumlah',
  'label.salesTotal': 'Jualan',
  'label.expenseTotal': 'Perbelanjaan',
  'label.receiptCount': 'Resit',
  'label.todayCount': '{r} resit · {s} jualan',

  // Chips / tabs / footer
  'chip.incomplete': 'Belum lengkap',
  'tab.item': 'Item',
  'tab.today': 'Hari ini',
  'tab.thisWeek': 'Minggu ini',
  'tab.thisMonth': 'Bulan ini',
  'footer.notEinvoice': 'Resit ini bukan e-Invois',

  // Placeholders
  'placeholder.search': 'Cari pembekal atau tarikh',
  'placeholder.email': 'E-mel',
  'placeholder.password': 'Kata laluan',
  'placeholder.supplier': 'Nama pembekal',
  'placeholder.money': '0.00',
  'placeholder.dessertName': 'Nama pencuci mulut',

  // Field labels
  'field.email': 'E-mel',
  'field.password': 'Kata laluan',
  'field.receiptDate': 'Tarikh resit',
  'field.supplier': 'Pembekal',
  'field.total': 'Jumlah (RM)',
  'field.tax': 'Cukai/SST (RM, jika ada)',
  'field.category': 'Kategori',
  'field.dessertName': 'Nama pencuci mulut',
  'field.usualPrice': 'Harga biasa (RM)',
  'field.quantity': 'Kuantiti',
  'field.price': 'Harga (RM)',
  'field.discount': 'Diskaun (RM, pilihan)',
  'field.dailyTotalAmount': 'Jumlah hari ini (RM)',
  'field.businessName': 'Nama perniagaan',

  // Hints
  'hint.checkDate': 'Tukar jika tarikh resit bukan hari ini',
  'hint.keepPaper': 'Simpan resit kertas asal juga',
  'hint.tapDessert': 'Tekan pencuci mulut untuk jual',

  // Errors
  'err.required': 'Wajib diisi',
  'err.email': 'Format e-mel tidak betul',
  'err.totalRequired': 'Masukkan jumlah atau ambil gambar',
  'err.money': 'Masukkan amaun seperti 12.50',
  'err.quantity': 'Kuantiti mesti 1 atau lebih',
  'err.discountTooHigh': 'Diskaun melebihi jumlah',
  'err.dateFuture': 'Tarikh tidak boleh selepas hari ini',
  'err.tooLong': 'Terlalu panjang',
  'err.dessertExists': 'Nama ini sudah ada',
  'err.mixedHasDaily': 'Hari ini sudah ada Jumlah harian. Padam jumlah hari ini dahulu.',
  'err.mixedHasItems': 'Hari ini sudah ada jualan item. Padam jualan item hari ini dahulu.',

  // Banner
  'banner.demo': 'Mod demo: data rekaan. Jangan muat naik resit peribadi.',
  'hint.sampleReceipt': 'Muat turun resit contoh untuk cuba: {link}',
  'label.sampleReceipt': 'resit demo (imej)',


  // Sales resit (S12, TASK-041)
  'btn.makeResit': 'Buat Resit',
  'title.resit': 'Resit jualan',
  'label.resitNo': 'No. resit',
  'label.resitDate': 'Tarikh',
  'label.resitItems': 'Item',
  'label.resitTotal': 'Jumlah',
  'btn.share': 'Kongsi',
  'btn.download': 'Muat turun',
  'label.noBusinessName': 'Nama perniagaan belum diisi',
  'msg.resitSaved': 'Resit disimpan',


  // AI receipt reading (TASK-048, §8.8)
  'msg.aiReading': 'Sedang membaca resit…',
  'msg.aiFailed': 'Bacaan AI tidak berjaya. Isi secara manual.',
  'btn.useAi': 'Guna AI?',
  'msg.aiConsentBody': 'Gambar resit akan dihantar ke perkhidmatan AI untuk dibaca. Butiran yang dicadangkan akan diisi supaya anda boleh semak. Anda boleh tarik balik kebenaran ini pada bila-bila masa di halaman Privasi.',
  'label.aiPermission': 'Kebenaran AI',
  'tag.aiCheck': 'Sila semak',
  'hint.aiMissing': 'Maklumat tiada pada resit, sila isi',
  'warn.aiTotalMismatch': 'Jumlah tidak sepadan, sila semak',
  'label.aiToggle': 'Baca resit dengan AI',
  'notice.bodyV2': 'Aplikasi ini menyimpan: e-mel log masuk anda, rekod jualan dan perbelanjaan yang anda masukkan, gambar resit yang anda ambil, dan pilihan persetujuan anda. Data disimpan di pelayan awan (Supabase, Singapura). Hanya akaun anda boleh melihat rekod anda; pasukan pembangun boleh mengakses data hanya untuk tujuan teknikal. Jika anda bersetuju, gambar resit yang anda pilih akan dihantar kepada perkhidmatan AI untuk membaca butiran (nama pembekal, tarikh, jumlah) dan mencadangkannya supaya anda boleh semak dan simpan. Gambar tidak dihantar kepada mana-mana perkhidmatan AI tanpa kebenaran anda. Aplikasi ini bukan perkhidmatan e-Invois dan bukan nasihat cukai. Simpan resit kertas asal anda. Anda boleh padam mana-mana rekod pada bila-bila masa. Untuk padam semua data, hubungi pasukan.',

  // Screen titles
  'title.login': 'ResitKu',
  'title.find': 'Cari resit',
  'title.receipt': 'Resit',
  'title.sell': 'Jual',
  'title.desserts': 'Pencuci mulut saya',
  'title.records': 'Rekod',
  'title.privacy': 'Privasi',
  'title.receiptDetails': 'Butiran resit',
  'title.demo': 'Demo',

  // Privacy notice (§13.4)
  'notice.title': 'Notis privasi',
  'notice.body':
    'Aplikasi ini menyimpan: e-mel log masuk anda, rekod jualan dan perbelanjaan yang anda masukkan, gambar resit yang anda ambil, dan pilihan persetujuan anda. Data disimpan di pelayan awan (Supabase, Singapura). Hanya akaun anda boleh melihat rekod anda; pasukan pembangun boleh mengakses data hanya untuk tujuan teknikal. Gambar tidak dihantar kepada mana-mana perkhidmatan AI. Aplikasi ini bukan perkhidmatan e-Invois dan bukan nasihat cukai. Simpan resit kertas asal anda. Anda boleh padam mana-mana rekod pada bila-bila masa. Untuk padam semua data, hubungi pasukan.',
  'notice.consentDate': 'Anda bersetuju pada: {date}',
  'notice.deleteAll': 'Untuk padam semua data, hubungi pasukan.',

  // Categories
  'cat.bahan_mentah': 'Bahan mentah',
  'cat.pembungkusan': 'Pembungkusan',
  'cat.lain_lain': 'Lain-lain',
  'cat.none': '—',
};
