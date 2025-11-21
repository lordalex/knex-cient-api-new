import axios from 'axios';

// Define the API base URL
const API_BASE_URL = 'https://northamerica-northeast2-knex-client24.cloudfunctions.net/api';

// Define the idToken (replace with a valid token)
const idToken = 'eyJhbGciOiJSUzI1NiIsImtpZCI6ImMwYTQwNGExYTc4ZmUzNGM5YTVhZGU5NTBhMjE2YzkwYjVkNjMwYjMiLCJ0eXAiOiJKV1QifQ.eyJpc3MiOiJodHRwczovL3NlY3VyZXRva2VuLmdvb2dsZS5jb20va25leC1jbGllbnQyNCIsImF1ZCI6ImtuZXgtY2xpZW50MjQiLCJhdXRoX3RpbWUiOjE3MzU0MDQ5OTcsInVzZXJfaWQiOiJzVXF4VkdRYmZSUHhsNVQ5VVQ2ZVluVmlMWDgzIiwic3ViIjoic1VxeFZHUWJmUlB4bDVUOVVUNmVZblZpTFg4MyIsImlhdCI6MTczNTc0NzUyMywiZXhwIjoxNzM1NzUxMTIzLCJlbWFpbCI6Imdhc3NhaGFyYUBnbWFpbC5jb20iLCJlbWFpbF92ZXJpZmllZCI6ZmFsc2UsImZpcmViYXNlIjp7ImlkZW50aXRpZXMiOnsiZW1haWwiOlsiZ2Fzc2FoYXJhQGdtYWlsLmNvbSJdfSwic2lnbl9pbl9wcm92aWRlciI6InBhc3N3b3JkIn19.Wyxi8yFMl_7vNqOvWZHiPSlHjGQ77ly2aHzWJY6T8kp6jurL88GyWWLgAmAyDHbx5B9s1lycHr-TAwKyUQjWsTu-W6olHpoBwuUOuPro4BIGHnDfWwFVthWu-qDZ4sWy3ur0iaUAgcbc58w3ZLJLM92UMn4ir33uQ2JPxUNOY97uhS-NR7ZsYOW2IkaBvvsnp0uVMD-Kvn2eIZTvg1NCOtV5WYSrpZYSRS_2DAK599ueXWPFqBBv-MFRLp97ulndSvd75u5Y3V09cUkQZOb3ySWySfh9gUQ2SnjzSP0uTDtj9KtmKSnVQiGsidwYLj5-k_ksDTQzWgHl4u7rD1qkLQ';


// Define a type for the Site object
interface Site {
  id: string;
  name: string;
  Company: string;
  Address: string;
  image: string;
  price: number;
  coordinates?: { latitude: number; longitude: number }; // Optional coordinates
}

// Function to get coordinates from an address using OpenStreetMap Nominatim API
async function getCoordinates(address: string) {
  try {
    const response = await axios.get(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}`
    );
    const results = response.data;
    if (results.length > 0) {
      const { lat, lon } = results[0];
      return { latitude: parseFloat(lat), longitude: parseFloat(lon) };
    } else {
      throw new Error('No results found for the address.');
    }
  } catch (error: any) {
    console.error('Error fetching coordinates:', error.message);
    return null;
  }
}

// Define the data for 4 companies, each with a site and a location
const companies = [
  {
    company: {
      id: 'company-1',
      name: 'Company A',
    },
    site: {
      id: 'site-1',
      name: 'Site A',
      Company: 'company-1', // Reference to the company
      Address: '1000 Rue de la Gauchetière, Montreal, QC H3B 4W5', // Address in Montreal
      image: 'https://firebasestorage.googleapis.com/v0/b/knex-client24.appspot.com/o/a-photo-of-a-restaurant-dish-of-grilled-_6iPlg8CEQxiuyO5pWfSXxA_rN2mBlNmT4KwToKbBOfNkw.jpeg?alt=media&token=08732f94-b1cd-48ca-8b1b-24f3d127b572', // Image URL
      price: 50.0, // Price for the site
    },
    location: {
      id: 'location-1',
      name: 'Location A',
      Site: 'site-1', // Reference to the site
      parkingSpaces: [], // Empty array for parking spaces
      lockerSpaces: [], // Empty array for locker spaces
      events: [], // Empty array for events
    },
  },
  {
    company: {
      id: 'company-2',
      name: 'Company B',
    },
    site: {
      id: 'site-2',
      name: 'Site B',
      Company: 'company-2', // Reference to the company
      Address: '1250 René-Lévesque Blvd W, Montreal, QC H3B 4W8', // Address in Montreal
      image: 'https://firebasestorage.googleapis.com/v0/b/knex-client24.appspot.com/o/a-photo-of-a-restaurant-dish-there-s-a-p_5S-kQdjxQciSes6eTUIJqA_rN2mBlNmT4KwToKbBOfNkw.jpeg?alt=media&token=857469d9-74b2-4879-a4e6-d3b945045ccb', // Image URL
      price: 75.0, // Price for the site
    },
    location: {
      id: 'location-2',
      name: 'Location B',
      Site: 'site-2', // Reference to the site
      parkingSpaces: [], // Empty array for parking spaces
      lockerSpaces: [], // Empty array for locker spaces
      events: [], // Empty array for events
    },
  },
  {
    company: {
      id: 'company-3',
      name: 'Company C',
    },
    site: {
      id: 'site-3',
      name: 'Site C',
      Company: 'company-3', // Reference to the company
      Address: '2000 Mansfield St, Montreal, QC H3A 2A5', // Address in Montreal
      image: 'https://firebasestorage.googleapis.com/v0/b/knex-client24.appspot.com/o/a-photo-of-a-restaurant-dish-there-s-a-p_vVw0E-dsRnuNNHcT_alRyA_rN2mBlNmT4KwToKbBOfNkw.jpeg?alt=media&token=209892e1-12ab-4dd6-9835-f7e5ded9ebcc', // Image URL
      price: 100.0, // Price for the site
    },
    location: {
      id: 'location-3',
      name: 'Location C',
      Site: 'site-3', // Reference to the site
      parkingSpaces: [], // Empty array for parking spaces
      lockerSpaces: [], // Empty array for locker spaces
      events: [], // Empty array for events
    },
  },
  {
    company: {
      id: 'company-4',
      name: 'Company D',
    },
    site: {
      id: 'site-4',
      name: 'Site D',
      Company: 'company-4', // Reference to the company
      Address: '1501 McGill College Ave, Montreal, QC H3A 3M8', // Address in Montreal
      image: 'https://firebasestorage.googleapis.com/v0/b/knex-client24.appspot.com/o/a-photo-of-a-restaurant-dish-of-grilled-_6iPlg8CEQxiuyO5pWfSXxA_rN2mBlNmT4KwToKbBOfNkw.jpeg?alt=media&token=08732f94-b1cd-48ca-8b1b-24f3d127b572', // Image URL
      price: 125.0, // Price for the site
    },
    location: {
      id: 'location-4',
      name: 'Location D',
      Site: 'site-4', // Reference to the site
      parkingSpaces: [], // Empty array for parking spaces
      lockerSpaces: [], // Empty array for locker spaces
      events: [], // Empty array for events
    },
  },
];

// Function to insert data using the /insert endpoint
async function insertData(modelName: string, data: any) {
  try {
    const response = await axios.post(`${API_BASE_URL}/insert`, {
      idToken,
      data: {
        modelName,
        insData: data,
      },
    });
    console.log(`Inserted ${modelName}:`, response.data);
  } catch (error: any) {
    console.error(`Error inserting ${modelName}:`, error.response?.data || error.message);
  }
}

// Insert companies, sites, and locations
async function insertCompanies() {
  for (const { company, site, location } of companies) {
    // Fetch coordinates for the site address
    const coordinates = await getCoordinates(site.Address);
    if (coordinates) {
      // Add coordinates to the site
      (site as Site).coordinates = coordinates;
    }

    // Insert the company, site, and location
    await insertData('Company', company);
    await insertData('Site', site);
    await insertData('Location', location);
  }
}

// Run the insertion
insertCompanies();