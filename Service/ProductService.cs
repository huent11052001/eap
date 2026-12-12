using MongoDB.Driver;
using WebApplication1.Models;

namespace WebApplication1.Services
{
    public class ProductService
    {
        private readonly IMongoCollection<Product> _products;

        public ProductService(IConfiguration configuration)
        {
            var connectionString =
                configuration["MongoDb:ConnectionString"];

            var databaseName =
                configuration["MongoDb:DatabaseName"];

            var client = new MongoClient(connectionString);
            var database = client.GetDatabase(databaseName);

            _products =
                database.GetCollection<Product>("Products");
        }

        public async Task<List<Product>> GetAllAsync()
        {
            return await _products
                .Find(_ => true)
                .ToListAsync();
        }

        public async Task<Product?> GetByIdAsync(string id)
        {
            return await _products
                .Find(x => x.Id == id)
                .FirstOrDefaultAsync();
        }

        public async Task CreateAsync(Product product)
        {
            await _products.InsertOneAsync(product);
        }

        public async Task UpdateAsync(string id, Product product)
        {
            await _products.ReplaceOneAsync(
                x => x.Id == id,
                product);
        }

        public async Task DeleteAsync(string id)
        {
            await _products.DeleteOneAsync(x => x.Id == id);
        }
    }
}