exports.getMemberDashboard = async (req, res) => {
    const user_id = req.user.id;
  
    try {
  
      const [[profile]] = await pool.query(
        `SELECT id, name, email, role, points FROM users WHERE id = ?`,
        [user_id]
      );
  
      const [activeLoans] = await pool.query(
        `SELECT bt.*, b.title 
         FROM borrow_transactions bt
         JOIN books_copy bc ON bt.copy_id = bc.id
         JOIN books b ON bc.book_id = b.book_id
         WHERE bt.user_id = ? AND bt.status = 'borrowed'`,
        [user_id]
      );
  
      const [history] = await pool.query(
        `SELECT bt.*, b.title 
         FROM borrow_transactions bt
         JOIN books_copy bc ON bt.copy_id = bc.id
         JOIN books b ON bc.book_id = b.book_id
         WHERE bt.user_id = ?
         ORDER BY bt.borrow_date DESC`,
        [user_id]
      );
  
      const [reservations] = await pool.query(
        `SELECT r.*, b.title
         FROM reservations r
         JOIN books b ON r.book_id = b.book_id
         WHERE r.user_id = ? AND r.status='waiting'`,
        [user_id]
      );
  
      const [fines] = await pool.query(
        `SELECT * FROM fines WHERE user_id = ? AND status = 'unpaid'`,
        [user_id]
      );
  
      const [rewardAvailable] = await pool.query(
        `SELECT r.* FROM rewards r 
         WHERE r.required_points <= ?`,
        [profile.points]
      );
  
      res.json({
        profile,
        active_loans: activeLoans,
        loan_history: history,
        reservations,
        fines,
        reward_available: rewardAvailable
      });
  
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  };
  