import request from 'sync-request';
import config from '../config.json';

// Create constant for server url
const SERVER_URL = `${config.url}:${config.port}`;

// Create universal return type for typescript safety
// This is to prevent redundant creation of return type for EVERY wrapper
interface requestResult { 
    body: any; 
    statusCode: number; 
};