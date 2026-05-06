# Personal Finance Tracker

A modern, responsive web application for tracking personal expenses with visual insights and data management capabilities.

## Features

### 📊 **Expense Tracking**
- Add, view, and delete expenses
- Categorize expenses (Food, Transport, Shopping, Entertainment, Bills, Healthcare, Education, Other)
- Real-time summary cards showing total, monthly, daily expenses, and transaction count

### 📈 **Visual Analytics**
- **Category Chart**: Doughnut chart showing expense distribution by category
- **Trend Chart**: Line chart displaying monthly spending trends over the last 6 months
- Real-time chart updates as you add/remove expenses

### 🔍 **Search & Filter**
- Search expenses by description
- Filter by category
- Filter by specific date
- Combined filtering for precise expense tracking

### 💾 **Data Management**
- **Local Storage**: All data persists locally in your browser
- **Export**: Download expenses as JSON file for backup
- **Import**: Upload previously exported expense data
- No server required - completely offline capable

### 🎨 **Modern UI**
- Responsive design works on desktop, tablet, and mobile
- Clean, intuitive interface with TailwindCSS
- Smooth animations and transitions
- Toast notifications for user feedback

## Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Styling**: TailwindCSS
- **Charts**: Chart.js
- **Icons**: Font Awesome
- **Storage**: Browser LocalStorage

## Getting Started

1. **Open the Application**
   ```bash
   # Simply open index.html in your web browser
   open index.html
   ```

2. **Start Tracking Expenses**
   - Fill in the expense form (description, amount, category, date)
   - Click "Add Expense" to save it
   - View your expenses in the table below

3. **Analyze Your Spending**
   - Check the summary cards for quick insights
   - View the category distribution chart
   - Monitor monthly trends

## Usage Tips

### Adding Expenses
- **Description**: Be specific (e.g., "Coffee at Starbucks" instead of just "Coffee")
- **Categories**: Choose the most appropriate category for better insights
- **Dates**: You can add expenses for past dates to build historical data

### Managing Data
- **Export**: Regularly export your data as backup
- **Import**: Merge data from different devices or restore from backup
- **Delete**: Remove incorrect or duplicate expenses with the trash icon

### Viewing Insights
- **Search**: Find specific expenses quickly
- **Filters**: Focus on particular categories or time periods
- **Charts**: Understand your spending patterns at a glance

## File Structure

```
personal-finance-tracker/
├── index.html          # Main application HTML
├── app.js              # JavaScript application logic
└── README.md           # This documentation
```

## Data Privacy

- All data is stored locally in your browser using LocalStorage
- No data is sent to external servers
- You have complete control over your financial data
- Export functionality allows you to keep backups

## Browser Compatibility

- Chrome/Chromium (recommended)
- Firefox
- Safari
- Edge
- Modern mobile browsers

## Future Enhancements

- Budget setting and tracking
- Recurring expense management
- Advanced filtering options
- Data export to CSV/Excel
- Dark mode support
- Multi-currency support

## Troubleshooting

### Data Not Saving
- Ensure LocalStorage is enabled in your browser
- Check browser settings for local storage permissions

### Charts Not Displaying
- Ensure JavaScript is enabled
- Check browser console for any errors
- Try refreshing the page

### Import Issues
- Verify the imported file is valid JSON
- Check that the file contains an array of expense objects

---

**Made with ❤️ for personal finance management**
