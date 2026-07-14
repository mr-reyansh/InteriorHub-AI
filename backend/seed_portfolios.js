require('dotenv').config();
const { connectDB, executeQuery } = require('./src/config/db');

async function seedPortfolios() {
  await connectDB();
  try {
    const designersRes = await executeQuery('SELECT id FROM Designers');
    const designers = designersRes.recordset;

    const styles = ['Modern', 'Contemporary', 'Minimalist', 'Scandinavian', 'Industrial', 'Mid-Century'];
    const rooms = ['Living Room', 'Bedroom', 'Kitchen', 'Home Office', 'Dining Room'];
    const imageUrls = [
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1595515106969-1ce29566ff1c?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1616486028385-d8be923831be?auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&q=80'
    ];

    let count = 0;
    for (const d of designers) {
      const exist = await executeQuery('SELECT COUNT(*) as c FROM Portfolios WHERE designer_id = @id', { id: d.id });
      if (exist.recordset[0].c < 3) {
        for (let i = 0; i < 3; i++) {
          const style = styles[Math.floor(Math.random() * styles.length)];
          const room = rooms[Math.floor(Math.random() * rooms.length)];
          const img = imageUrls[Math.floor(Math.random() * imageUrls.length)];
          
          await executeQuery(
            "INSERT INTO Portfolios (designer_id, title, description, image_url, blob_name, style_tags, room_type, project_cost, project_year, is_featured, display_order) VALUES (@did, @title, @desc, @img, @blob, @tags, @room, @cost, @year, 1, @order)",
            {
              did: d.id,
              title: style + ' ' + room,
              desc: 'A beautiful ' + style.toLowerCase() + ' ' + room.toLowerCase() + ' transformation.',
              img: img,
              blob: 'seed_portfolio_' + d.id + '_' + i + '.jpg',
              tags: JSON.stringify([style, 'Trending']),
              room: room,
              cost: 5000 + (Math.random() * 10000),
              year: 2024 - Math.floor(Math.random() * 3),
              order: i
            }
          );
          count++;
        }
      }
    }
    console.log('Seeded ' + count + ' portfolio entries.');
  } catch (err) {
    console.error(err);
  }
  process.exit(0);
}
seedPortfolios();
