/* Original practical reading: the guide catalogue and article bodies. */
window.RTGuides = [
  { id: 'first-plan', category: 'Getting started', title: 'A budget you can actually live with', subtitle: 'Start with your real life, then give every dollar a direction.', time: '4 min read', icon: 'book',
    intro: 'A useful budget should make the next decision easier. You don’t need perfect records or a brand-new routine to begin. One ordinary month is enough.',
    sections: [
      ['Start with what arrives', 'Use the pay that reaches your account after tax and deductions. If your income varies, plan around a quieter month. Give any extra pay a job only after it arrives.'],
      ['Make room for the predictable', 'Write down housing, groceries, transport, utilities, and health costs first. Include bills that arrive once a year by setting aside a small amount each month. An annual bill divided by twelve is a much smaller surprise.'],
      ['Leave space for being human', 'Coffee with a friend and a family meal can belong in the plan. Give flexible spending a clear limit instead of pretending it will disappear. A plan you can repeat beats a strict plan you abandon.'],
      ['Close the loop together', 'Take ten minutes at the end of the week. Check what changed, move money if needed, and agree on one small adjustment. Your budget is a conversation, not a verdict.']
    ], action: 'Try it now: open Monthly budget and adjust one category to match a real household bill.', route: '#/budget' },
  { id: 'rule', category: 'Getting started', title: 'Make 50 / 30 / 20 your starting point', subtitle: 'A simple rule, with enough room for your own circumstances.', time: '3 min read', icon: 'wallet',
    intro: 'The 50 / 30 / 20 rule divides take-home pay into needs, wants, and savings. It is a starting point for a discussion, not a test your household has to pass.',
    sections: [
      ['50% for everyday needs', 'Housing, basic food, essential travel, utilities, and health costs go here. If these already take more than half your income, start with the real figure and look for changes over time.'],
      ['30% for flexible wants', 'Meals out, entertainment, and optional shopping make life more enjoyable. You can choose to spend less here when another goal matters more.'],
      ['20% for your future', 'Emergency savings and longer-term goals belong here. Minimum debt payments are obligations; extra repayments can share this future-focused portion. This example household tracks savings goals only.'],
      ['Adjust without losing the whole', 'Use the calculator to try a different split. Keep the three parts at 100%, then compare the amounts with your actual bills. A useful split fits your life and leaves a route forward.']
    ], action: 'Try the live calculator beside the guide cards, then compare it with your monthly plan.', route: '#/budget' },
  { id: 'groceries', category: 'Spending smarter', title: 'Give your grocery list a little structure', subtitle: 'Less food waste, fewer extra trips, more breathing room.', time: '3 min read', icon: 'basket',
    intro: 'A grocery budget works best when it follows how your household actually eats. Start with a week, a short list, and the food you already have.',
    sections: [
      ['Shop your kitchen first', 'Choose two meals around ingredients already in the cupboard or freezer. Put the food that needs using near the front so it stays in sight.'],
      ['Plan for the busy evening', 'Keep one quick meal in reserve. An easy dinner at home can be more valuable than an ambitious meal plan that falls apart when everyone gets home late.'],
      ['Compare the full month', 'A large shop can make one week look expensive while covering the next. Use the category filter to see the monthly total before deciding that you have gone off track.']
    ], action: 'Explore the Groceries category in Expenses and see how individual shops add up.', route: '#/expenses', filter: 'groceries' },
  { id: 'buffer', category: 'Saving steadily', title: 'Build a buffer, one ordinary month at a time', subtitle: 'Your first milestone can be smaller than you think.', time: '4 min read', icon: 'shield',
    intro: 'An emergency fund buys time when something unexpected happens. You can begin with one small repair, then one month of essentials, and grow from there.',
    sections: [
      ['Choose a useful first milestone', 'Think of a bill that would be difficult to cover today. Use that amount as your first marker instead of waiting until a much larger target feels possible.'],
      ['Keep the purpose clear', 'A vacation and an emergency fund deserve separate goals. Naming the job of each pot makes it easier to know when to use it and when to leave it alone.'],
      ['Make progress repeatable', 'Choose a contribution that fits the month. If money is left after the essentials, add a little extra. A smaller contribution is still progress.'],
      ['Rebuild after using it', 'Using an emergency fund for an emergency is the plan working. Afterward, review your monthly contribution and begin replenishing it at a manageable pace.']
    ], action: 'Open Savings goals and add a contribution from the money left this month.', route: '#/goals' },
  { id: 'check-in', category: 'Spending smarter', title: 'The ten-minute household money check-in', subtitle: 'A small weekly habit that keeps the bigger plan in view.', time: '2 min read', icon: 'cup',
    intro: 'Choose a quiet moment and bring the numbers, not blame. A short, regular conversation helps everyone see what the household is working toward.',
    sections: [
      ['Notice one thing that went well', 'Start with a practical win: a bill paid, a grocery shop that stretched further, or a small amount added to savings.'],
      ['Look at the next seven days', 'Check the bills and plans coming up. A birthday or school activity is easier to budget for before the money is spent.'],
      ['Make one decision together', 'Pick one adjustment and write it into the plan. Then stop. Keeping the check-in brief makes it easier to come back next week.']
    ], action: 'Use the overview to pick one category for your next household conversation.', route: '#/' }
];
