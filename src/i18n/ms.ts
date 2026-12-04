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
  // Enhancement round 2 (FQ-088, §13.3)
  // FQ-086/087 (§13.3)
  'label.topSellers': 'Paling laris',
  'label.soldQty': '{n} unit',
  'hint.dailyTotalNotInTopSellers': 'Jualan jumlah harian tidak dikira dalam senarai ini.',
  'label.spendingByCategory': 'Perbelanjaan ikut kategori',
  'label.noCategory': 'Tiada kategori',
  'btn.prevPeriod': 'Tempoh sebelum',
  'btn.nextPeriod': 'Tempoh seterusnya',
  // FQ-084 / FEAT-023 (§13.3)
  'btn.account': 'Akaun',
  'title.account': 'Akaun',
  'label.signedInAs': 'Log masuk sebagai {email}',
  'label.demoAccount': 'Akaun demo (data contoh)',
  // FQ-082
  'msg.businessNameSaved': 'Nama perniagaan disimpan',
  // FQ-083 (§13.4 AI permission state text)
  'hint.aiPermission': 'Jika AI dibenarkan, gambar resit yang anda ambil dihantar kepada ILMU oleh YTL AI Labs untuk membaca pembekal, tarikh dan jumlah. Anda semak setiap butiran sebelum simpan. Jika tidak dibenarkan, tiada gambar dihantar dan anda isi resit sendiri. Jangan guna AI untuk resit yang menunjukkan nama penuh, nombor telefon, alamat atau butiran bank.',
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


  // AI receipt reading (TASK-048, §8.8; FQ-030: exact §13.4 text)
  'msg.aiReading': 'Sedang membaca resit…',
  'msg.aiFailed': 'Bacaan AI tidak berjaya. Isi secara manual.',
  'btn.aiExtract': 'Ekstrak resit',
  'label.aiPermission': 'Kebenaran AI',
  'label.aiStateOn': 'AI: Dibenarkan',
  'label.aiStateOff': 'AI: Tidak dibenarkan',
  'btn.aiAllow': 'Benarkan AI',
  'btn.aiWithdraw': 'Tarik balik kebenaran',
  'msg.aiConsentPrompt': 'Ekstrak resit dengan AI? Gambar resit ini akan dihantar kepada ILMU oleh YTL AI Labs untuk mengekstrak pembekal, tarikh dan jumlah. Anda akan semak dulu sebelum simpan. Tiada gambar dihantar jika anda pilih Tidak. Jangan ekstrak resit yang menunjukkan nama penuh, nombor telefon, alamat atau butiran bank. Anda boleh ubah pilihan ini di Privasi.',
  'btn.aiYes': 'Ya, benarkan',
  'btn.aiNo': 'Tidak, isi sendiri',
  'hint.aiSensitive': 'Hanya ekstrak resit yang tidak sensitif',
  'tag.aiCheck': 'Sila semak',
  'hint.aiMissing': 'Maklumat tiada pada resit, sila isi',
  'warn.aiTotalMismatch': 'Jumlah tidak sepadan, sila semak',
  'label.aiToggle': 'Baca resit dengan AI',
  'btn.requestDeleteAll': 'Minta padam semua data',
  'msg.confirmRequestDelete': 'Minta pasukan memadam akaun, rekod dan gambar anda dalam masa 7 hari?',
  'msg.requestSent': 'Permintaan dihantar. Pasukan akan memadam data anda dalam masa 7 hari.',
  // FQ-058: show WHEN the open request was filed (FEAT-022)
  'msg.requestOpenDate': 'Permintaan padam dihantar pada {date}. Pasukan akan memadam data anda dalam masa 7 hari.',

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
  'notice.bodyV2': '**Notis privasi ResitKu** (versi 2)\n*ResitKu ialah prototaip untuk Ilmucode Jom Bina Hackathon. Pengekstrakan gambar resit dilakukan oleh model ILMU oleh YTL AI Labs.*\n\n**1. Siapa kami**\nResitKu dibina oleh pasukan pelajar ResitKu untuk Ilmucode Jom Bina Hackathon. Kami bertanggungjawab ke atas data anda dalam aplikasi ini. Untuk sebarang permintaan, gunakan butang **Minta padam semua data** di **Privasi**, atau hubungi ahli pasukan yang memperkenalkan aplikasi ini kepada anda.\n\n**2. Data yang disimpan**\n- E-mel log masuk anda\n- Resit pembekal yang anda simpan: gambar resit, tarikh, nama pembekal, jumlah, cukai dan kategori\n- Rekod jualan dan senarai pencuci mulut anda\n- Nama perniagaan (jika anda isi, untuk resit jualan)\n- Pilihan persetujuan anda (notis ini dan kebenaran AI) dan tarikhnya\n- Rekod penggunaan AI: masa, berjaya atau gagal, tempoh. **Tiada gambar atau teks resit disimpan dalam rekod ini.**\n\nKami tidak meminta No. IC, TIN, alamat, butiran bank atau butiran pembeli.\n\n**3. Siapa yang memproses data anda**\n|Siapa|Apa yang mereka lakukan|Data yang mereka terima|\n|Pasukan ResitKu|Membina dan menjaga aplikasi. Boleh mengakses data hanya untuk membaiki masalah teknikal|Semua data di atas, hanya bila perlu|\n|Supabase (pelayan di Singapura)|Menyimpan akaun, rekod dan gambar resit anda|Semua data di atas|\n|Model ILMU oleh YTL AI Labs (api.ilmu.ai)|Mengekstrak butiran resit daripada gambar, hanya jika anda benarkan AI|Hanya gambar resit yang anda pilih untuk diekstrak|\n|Amazon Web Services (AWS, Singapura)|Menghantar halaman aplikasi, dan menghantar gambar yang anda pilih kepada model ILMU|Alamat IP dan maklumat pelayar biasa; gambar yang anda pilih hanya semasa diproses (tidak disimpan)|\n\n**4. AI (Ekstrak resit)**\n- Gambar dihantar kepada ILMU hanya selepas anda tekan **Ya** pada soalan kebenaran AI.\n- AI hanya mencadangkan butiran. Anda semak dan tekan Simpan sendiri. AI tidak menyimpan, mengubah atau memadam rekod anda.\n- Anda boleh tarik balik kebenaran AI pada bila-bila masa di **Privasi**. Selepas itu, tiada gambar dihantar kepada AI.\n- **Kami belum dapat mengesahkan** berapa lama YTL AI Labs menyimpan gambar yang dihantar, atau sama ada ia digunakan untuk tujuan lain. Penggunaan ILMU tertakluk kepada terma YTL AI Labs. Jika anda tidak mahu gambar dihantar, pilih **Tidak**. Aplikasi tetap berfungsi sepenuhnya tanpa AI.\n- **Pilih resit yang tidak sensitif sahaja untuk diekstrak.** Elakkan resit yang menunjukkan nama penuh, nombor telefon, alamat, No. IC atau butiran bank. Untuk resit seperti itu, pilih **Tidak, isi sendiri**.\n- Sebelum dihantar, gambar dikecilkan dan maklumat tersembunyi dalam fail gambar (seperti lokasi GPS dan model telefon) dibuang.\n\n**5. Pilihan dan hak anda**\n- Anda boleh padam mana-mana resit atau jualan pada bila-bila masa. Gambar resit dipadam bersama.\n- Untuk padam akaun dan semua data, tekan **Minta padam semua data** di **Privasi**. Pasukan akan memadam akaun, rekod dan gambar anda dalam masa 7 hari.\n- Anda boleh baca notis ini semula di **Privasi**.\n\n**6. Penting**\n- Aplikasi ini bukan perkhidmatan e-Invois dan bukan nasihat cukai. Untuk soalan cukai, hubungi LHDN atau penasihat cukai.\n- Simpan resit kertas asal anda.\n\nDengan menekan **Setuju**, anda bersetuju data anda disimpan dan diproses seperti di atas. Kebenaran AI akan ditanya secara berasingan.',
  'notice.consentDate': 'Anda bersetuju pada: {date}',
  'notice.deleteAll': 'Untuk padam semua data, hubungi pasukan.',

  // Categories
  'cat.bahan_mentah': 'Bahan mentah',
  'cat.pembungkusan': 'Pembungkusan',
  'cat.lain_lain': 'Lain-lain',
  'cat.none': '—',
};
