const { sequelize } = require('./src/config/database');
const { User } = require('./src/models');

async function testDatabase() {
  try {
    // Test connection
    await sequelize.authenticate();
    console.log('Database connection successful');
    
    // Sync models
    await sequelize.sync({ alter: true });
    console.log('Database synced');
    
    // Check if users exist
    const userCount = await User.count();
    console.log(`Number of users in database: ${userCount}`);
    
    if (userCount === 0) {
      console.log('No users found, creating default admin user...');
      const bcrypt = require('bcryptjs');
      const adminPassword = await bcrypt.hash('admin123', 12);
      
      await User.create({
        username: 'admin',
        email: 'admin@vyapar.com',
        password: adminPassword,
        role: 'admin',
        isActive: true
      });
      
      console.log('Default admin user created:');
      console.log('Username: admin');
      console.log('Password: admin123');
    } else {
      // List all users
      const users = await User.findAll({
        attributes: ['id', 'username', 'email', 'role', 'isActive']
      });
      console.log('Existing users:');
      users.forEach(user => {
        console.log(`- ${user.username} (${user.email}) - ${user.role} - Active: ${user.isActive}`);
      });
    }
    
    await sequelize.close();
  } catch (error) {
    console.error('Error:', error);
  }
}

testDatabase(); 