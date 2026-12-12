using Microsoft.AspNetCore.Mvc;
using WebApplication1.Models;
using WebApplication1.Services;

namespace WebApplication1.Controllers
{
    [ApiController]
    [Route("api/categories")]
    public class CategoriesApiController : ControllerBase
    {
        private readonly CategoryService _categoryService;

        public CategoriesApiController(
            CategoryService categoryService)
        {
            _categoryService = categoryService;
        }

        // GET: /api/categories
        [HttpGet]
        public async Task<ActionResult<List<Category>>> GetAll()
        {
            var categories =
                await _categoryService.GetAllAsync();

            return Ok(categories);
        }

        // GET: /api/categories/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<Category>> GetById(
            string id)
        {
            var category =
                await _categoryService.GetByIdAsync(id);

            if (category == null)
            {
                return NotFound();
            }

            return Ok(category);
        }

        // POST: /api/categories
        [HttpPost]
        public async Task<ActionResult<Category>> Create(
            [FromBody] Category category)
        {
            await _categoryService.CreateAsync(category);

            return Ok(category);
        }

        // PUT: /api/categories/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(
            string id,
            [FromBody] Category category)
        {
            var existing =
                await _categoryService.GetByIdAsync(id);

            if (existing == null)
            {
                return NotFound();
            }

            category.Id = id;

            await _categoryService.UpdateAsync(
                id,
                category);

            return NoContent();
        }

        // DELETE: /api/categories/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var existing =
                await _categoryService.GetByIdAsync(id);

            if (existing == null)
            {
                return NotFound();
            }

            await _categoryService.DeleteAsync(id);

            return NoContent();
        }
    }
}