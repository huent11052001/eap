using MongoDB.Driver;
using WebApplication1.Models;

namespace WebApplication1.Services
{
    public class CategoryService
    {
        private readonly IMongoCollection<Category> _categories;

        public CategoryService(IConfiguration configuration)
        {
            var connectionString =
                configuration["MongoDb:ConnectionString"];

            var databaseName =
                configuration["MongoDb:DatabaseName"];

            var client = new MongoClient(connectionString);
            var database = client.GetDatabase(databaseName);

            _categories =
                database.GetCollection<Category>("Categories");
        }

        public async Task<List<Category>> GetAllAsync()
        {
            return await _categories
                .Find(_ => true)
                .ToListAsync();
        }

        public async Task<Category?> GetByIdAsync(string id)
        {
            return await _categories
                .Find(x => x.Id == id)
                .FirstOrDefaultAsync();
        }

        public async Task CreateAsync(Category category)
        {
            await _categories.InsertOneAsync(category);
        }

        public async Task UpdateAsync(
            string id,
            Category category)
        {
            await _categories.ReplaceOneAsync(
                x => x.Id == id,
                category);
        }

        public async Task DeleteAsync(string id)
        {
            await _categories.DeleteOneAsync(
                x => x.Id == id);
        }
    }
}