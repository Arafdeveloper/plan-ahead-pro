-- Delete test conversations with fake page_ids
DELETE FROM social_conversations WHERE page_id IN ('page_101', 'page_202');

-- Delete test conversations with no page_id (old test data)
DELETE FROM social_conversations WHERE page_id IS NULL AND sender_id IN ('test_sender_001', 'sender_rahul_01', '8801712345678', 'ig_user_ayesha');

-- Delete fake connected pages
DELETE FROM connected_pages WHERE page_id IN ('page_101', 'page_202');