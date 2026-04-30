import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';

dotenv.config({ path: '.env.local' });

async function testConnection() {
  const uri = process.env.MONGODB_URI;
  
  if (!uri) {
    throw new Error('Missing environment variable: MONGODB_URI');
  }
  
  console.log('Connecting to:', uri);
  
  try {
    const client = new MongoClient(uri);
    await client.connect();
    console.log('✅ Connected successfully to MongoDB!');
    
    const db = client.db('rental_system');
    
    // Test creating a collection
    await db.createCollection('test_collection');
    console.log('✅ Created test collection');
    
    // Test inserting data
    await db.collection('test_collection').insertOne({ 
      test: true, 
      date: new Date() 
    });
    console.log('✅ Inserted test document');
    
    // Show all collections
    const collections = await db.listCollections().toArray();
    console.log('\nCollections in database:');
    collections.forEach(c => console.log(`  - ${c.name}`));
    
    // Clean up test
    await db.collection('test_collection').drop();
    console.log('\n✅ Test cleanup done');
    
    await client.close();
    console.log('✅ Connection closed');
    
  } catch (error) {
    console.error('❌ Connection failed:', error);
  }
}

testConnection();