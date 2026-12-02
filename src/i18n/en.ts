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
  'notice.consentDate': 'You agreed on: {date}',
  'notice.deleteAll': 'To delete all your data, contact the team.',

  // Categories
  'cat.bahan_mentah': 'Raw materials',
  'cat.pembungkusan': 'Packaging',
  'cat.lain_lain': 'Others',
  'cat.none': '—',
};
