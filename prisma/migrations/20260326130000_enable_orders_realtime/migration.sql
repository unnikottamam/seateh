-- Enable Supabase Realtime on the orders table so that clients subscribed
-- via useRealtimeSoldCounts receive live updates when orders are created,
-- paid, or cancelled — allowing ticket availability to update in real-time
-- across all connected browsers without polling.
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
