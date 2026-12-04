// TASK-011: EN dictionary — identical key set to ms.ts (enforced by a unit test).
// English values from user_preview.md §13.3. Never use "profit".

export const en: Record<string, string> = {
  // Messages
  'msg.notSaved': 'Not saved yet. Try again.',
  'msg.saving': 'Saving…',
  'msg.receiptSaved': 'Receipt saved',
  'msg.saleSaved': 'Sale saved',
  'msg.deleted': 'Deleted',
  'msg.notDeleted': 'Not deleted yet. Try again.',
  'msg.nothingToday': 'Nothing recorded today',
  'msg.canYouRead': 'Can you read it?',
  'msg.noTotalCount': '{n} receipts have no total, not counted',
  'msg.confirmDeleteReceipt': 'Delete receipt and photo? This cannot be undone.',
  'msg.possibleDuplicate': 'May match a saved receipt',
  'msg.noMatch': 'No match',
  'msg.noReceiptsYet': 'No receipts saved yet',
  'msg.fileNotAccepted': 'File not accepted. Choose another photo.',
  'msg.draftRestored': 'Your unsaved details were restored.',
  'msg.sessionExpired': 'Please log in again. Your details are kept.',
  'msg.loginWrong': 'Wrong login details',
  'msg.couldNotLoad': 'Could not load',
  'msg.changedElsewhere': 'This record was changed elsewhere. Please check again.',
  'msg.discardConfirm': 'Discard the details you entered?',
  'msg.declined': 'You have not agreed. Real records cannot be saved.',
  'msg.nothingRecorded': 'Nothing recorded for this period',
  'msg.noDesserts': 'No saved desserts yet',
  'msg.confirmDeleteDessert': 'Delete this dessert? Old sales stay the same.',
  'msg.confirmDeleteSale': 'Delete this sale?',

  // Buttons
  'btn.retry': 'Try again',
  'btn.retake': 'Retake',
  'btn.continue': 'Continue',
  'btn.manual': 'Enter manually',
  'btn.more': 'More',
  'btn.less': 'Less',
  'btn.open': 'Open',
  'btn.saveAnyway': 'Save anyway',
  'btn.snapReceipt': 'Snap Receipt',
  'btn.findReceipt': 'Find receipt',
  'btn.sell': 'Sell',
  'btn.records': 'Records',
  'btn.privacy': 'Privacy',
  'btn.login': 'Log in',
  'btn.logout': 'Log out',
  // Enhancement round 2 (FQ-088, §13.3)
  'btn.prevPeriod': 'Previous period',
  'btn.nextPeriod': 'Next period',
  // FQ-084 / FEAT-023 (§13.3)
  'btn.account': 'Account',
  'title.account': 'Account',
  'label.signedInAs': 'Signed in as {email}',
  'label.demoAccount': 'Demo account (sample data)',
  // FQ-082
  'msg.businessNameSaved': 'Business name saved',
  // FQ-083 (§13.4 AI permission state text)
  'hint.aiPermission': 'When AI is allowed, the receipt photos you take are sent to ILMU by YTL AI Labs to read the supplier, date and total. You check every field before saving. When it is not allowed, no photo is sent and you type receipts yourself. Do not use AI for receipts that show a full name, phone number, address or bank details.',
  'btn.tryDemo': 'Try demo',
  'btn.agree': 'Agree',
  'btn.decline': "Don't agree",
  'btn.save': 'Save',
  'btn.back': 'Back',
  'btn.edit': 'Edit',
  'btn.delete': 'Delete',
  'btn.add': 'Add',
  'btn.cancel': 'Cancel',
  'btn.readNoticeAgain': 'Read the notice again',
  'btn.addDessert': 'Add dessert',
  'btn.resetDemo': 'Reset demo',
  'btn.home': 'Home',
  'btn.confirm': 'Delete',
  'btn.search': 'Search',

  // Labels
  'label.recent': 'Recently used',
  'label.dailyTotal': 'Daily total',
  'label.salesMinusExpenses': 'Sales minus expenses',
  'label.incomplete': 'Incomplete',
  'label.noSupplier': 'No supplier',
  'label.noTotal': 'No total',
  'label.salesTotal': 'Sales',
  'label.expenseTotal': 'Expenses',
  'label.receiptCount': 'Receipts',
  'label.todayCount': '{r} receipts · {s} sales',

  // Chips / tabs / footer
  'chip.incomplete': 'Incomplete',
  'tab.item': 'Item',
  'tab.today': 'Today',
  'tab.thisWeek': 'This week',
  'tab.thisMonth': 'This month',
  'footer.notEinvoice': 'This receipt is not an e-Invoice',

  // Placeholders
  'placeholder.search': 'Search supplier or date',
  'placeholder.email': 'Email',
  'placeholder.password': 'Password',
  'placeholder.supplier': 'Supplier name',
  'placeholder.money': '0.00',
  'placeholder.dessertName': 'Dessert name',

  // Field labels
  'field.email': 'Email',
  'field.password': 'Password',
  'field.receiptDate': 'Receipt date',
  'field.supplier': 'Supplier',
  'field.total': 'Total (RM)',
  'field.tax': 'Tax/SST (RM, if any)',
  'field.category': 'Category',
  'field.dessertName': 'Dessert name',
  'field.usualPrice': 'Usual price (RM)',
  'field.quantity': 'Quantity',
  'field.price': 'Price (RM)',
  'field.discount': 'Discount (RM, optional)',
  'field.dailyTotalAmount': "Today's total (RM)",
  'field.businessName': 'Business name',

  // Hints
  'hint.checkDate': 'Change if the receipt date is not today',
  'hint.keepPaper': 'Keep the paper original too',
  'hint.tapDessert': 'Tap a dessert to sell it',

  // Errors
  'err.required': 'Required',
  'err.email': 'Email format is not right',
  'err.totalRequired': 'Enter a total or take a photo',
  'err.money': 'Enter an amount like 12.50',
  'err.quantity': 'Quantity must be 1 or more',
  'err.discountTooHigh': 'Discount is more than the total',
  'err.dateFuture': 'Date cannot be after today',
  'err.tooLong': 'Too long',
  'err.dessertExists': 'This name already exists',
  'err.mixedHasDaily': 'Today already has a daily total. Delete it first.',
  'err.mixedHasItems': 'Today already has item sales. Delete them first.',

  // Banner
  'banner.demo': 'Demo mode: made-up data. Do not upload personal receipts.',
  'hint.sampleReceipt': 'Download the sample receipt to try it: {link}',
  'label.sampleReceipt': 'demo receipt (image)',


  // Sales resit (S12, TASK-041)
  'btn.makeResit': 'Buat Resit',
  'title.resit': 'Sales receipt',
  'label.resitNo': 'Receipt no.',
  'label.resitDate': 'Date',
  'label.resitItems': 'Item',
  'label.resitTotal': 'Total',
  'btn.share': 'Share',
  'btn.download': 'Download',
  'label.noBusinessName': 'Business name not set yet',
  'msg.resitSaved': 'Receipt saved',


  // AI receipt reading (TASK-048, §8.8; FQ-030: exact §13.4 text)
  'msg.aiReading': 'Reading the receipt…',
  'msg.aiFailed': 'AI reading failed. Please fill in manually.',
  'btn.aiExtract': 'Extract receipt',
  'label.aiPermission': 'AI permission',
  'label.aiStateOn': 'AI: Allowed',
  'label.aiStateOff': 'AI: Not allowed',
  'btn.aiAllow': 'Allow AI',
  'btn.aiWithdraw': 'Withdraw permission',
  'msg.aiConsentPrompt': 'Extract this receipt with AI? This receipt photo will be sent to ILMU by YTL AI Labs to extract the supplier, date and total. You check everything before saving. No photo is sent if you choose No. Do not extract receipts that show a full name, phone number, address or bank details. You can change this in Privacy.',
  'btn.aiYes': 'Yes, allow',
  'btn.aiNo': "No, I'll type it",
  'hint.aiSensitive': 'Only extract non-sensitive receipts',
  'tag.aiCheck': 'Please check',
  'hint.aiMissing': 'Not on the receipt, please fill in',
  'warn.aiTotalMismatch': 'Total does not match, please check',
  'label.aiToggle': 'Read receipts with AI',
  'btn.requestDeleteAll': 'Request deletion of all data',
  'msg.confirmRequestDelete': 'Ask the team to delete your account, records and photos within 7 days?',
  'msg.requestSent': 'Request sent. The team will delete your data within 7 days.',
  // FQ-058: show WHEN the open request was filed (FEAT-022)
  'msg.requestOpenDate': 'Delete request sent on {date}. The team will delete your data within 7 days.',

  // Screen titles
  'title.login': 'ResitKu',
  'title.find': 'Find receipt',
  'title.receipt': 'Receipt',
  'title.sell': 'Sell',
  'title.desserts': 'My desserts',
  'title.records': 'Records',
  'title.privacy': 'Privacy',
  'title.receiptDetails': 'Receipt details',
  'title.demo': 'Demo',

  // Privacy notice (§13.4)
  'notice.title': 'Privacy notice',
  'notice.body':
    'This app stores your login email, the sales and expense records you enter, the receipt photos you take, and your consent choice. Data is kept on a cloud server (Supabase, Singapore). Only your account can see your records; the development team can access data for technical purposes only. Photos are not sent to any AI service. This app is not an e-Invoice service and not tax advice. Keep your paper originals. You can delete any record at any time. To delete all your data, contact the team.',
  'notice.bodyV2': '**ResitKu privacy notice** (version 2)\n*ResitKu is a prototype for the Ilmucode Jom Bina Hackathon. Receipt photo extraction is done by the ILMU model by YTL AI Labs.*\n\n**1. Who we are**\nResitKu is built by the ResitKu student team for the Ilmucode Jom Bina Hackathon. We are responsible for your data in this app. For any request, use the **Request deletion of all data** button in **Privacy**, or contact the team member who introduced this app to you.\n\n**2. What we store**\n- Your login email\n- Supplier receipts you save: receipt photo, date, supplier name, total, tax and category\n- Your sales records and dessert list\n- Business name (if you enter it, for sales resits)\n- Your consent choices (this notice and AI permission) and their dates\n- AI usage records: time, success or failure, duration. **No photo or receipt text is kept in these records.**\n\nWe never ask for IC number, TIN, address, bank details or buyer details.\n\n**3. Who processes your data**\n|Who|What they do|Data they receive|\n|ResitKu team|Builds and maintains the app. Accesses data only to fix technical problems|All of the above, only when needed|\n|Supabase (servers in Singapore)|Stores your account, records and receipt photos|All of the above|\n|ILMU model by YTL AI Labs (api.ilmu.ai)|Extracts receipt details from a photo, only if you allow AI|Only the receipt photo you choose to extract|\n|Amazon Web Services (AWS, Singapore)|Delivers the app pages, and passes the photo you choose to the ILMU model|Your IP address and normal browser information; the photo you choose only while it is processed (not stored)|\n\n**4. AI (Extract receipt)**\n- A photo is sent to ILMU only after you tap **Yes** on the AI permission question.\n- AI only suggests details. You check them and tap Save yourself. AI never saves, changes or deletes your records.\n- You can withdraw AI permission at any time in **Privacy**. After that, no photos are sent to AI.\n- **We have not been able to confirm** how long YTL AI Labs keeps photos sent to it, or whether they are used for other purposes. Use of ILMU is subject to YTL AI Labs terms. If you do not want photos sent, choose **No**. The app works fully without AI.\n- **Only extract receipts that are not sensitive.** Avoid receipts that show a full name, phone number, address, IC number or bank details. For those, choose **No, I\'ll type it**.\n- Before sending, the photo is made smaller and hidden file information (such as GPS location and phone model) is removed.\n\n**5. Your choices and rights**\n- You can delete any receipt or sale at any time. The receipt photo is deleted with it.\n- To delete your account and all data, tap **Request deletion of all data** in **Privacy**. The team will delete your account, records and photos within 7 days.\n- You can read this notice again in **Privacy**.\n\n**6. Important**\n- This app is not an e-Invoice service and not tax advice. For tax questions, contact LHDN or a tax adviser.\n- Keep your paper receipts.\n\nBy tapping **Agree**, you agree that your data is stored and processed as described above. AI permission is asked separately.',
  'notice.consentDate': 'You agreed on: {date}',
  'notice.deleteAll': 'To delete all your data, contact the team.',

  // Categories
  'cat.bahan_mentah': 'Raw materials',
  'cat.pembungkusan': 'Packaging',
  'cat.lain_lain': 'Others',
  'cat.none': '—',
};
