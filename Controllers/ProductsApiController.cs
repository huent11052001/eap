using Microsoft.AspNetCore.Mvc;
using WebApplication1.Models;
using WebApplication1.Services;

namespace WebApplication1.Controllers
{
    [ApiController]
    [Route("api/products")]
    public class ProductsApiController : ControllerBase
    {
        private readonly ProductService _productService;

        public ProductsApiController(ProductService productService)
        {
            _productService = productService;
        }

        [HttpGet]
        public async Task<ActionResult<List<Product>>> GetAll()
        {
            var products = await _productService.GetAllAsync();

            return Ok(products);
        }

        [HttpPut("{id:length(24)}")]
        public async Task<IActionResult> Update(string id, Product product)
        {
            if (!MongoDB.Bson.ObjectId.TryParse(id, out _)) return BadRequest();
            if (await _productService.GetByIdAsync(id) == null) return NotFound();
            product.Id = id;
            await _productService.UpdateAsync(id, product);
            return NoContent();
        }

        [HttpDelete("{id:length(24)}")]
        public async Task<IActionResult> Delete(string id)
        {
            if (!MongoDB.Bson.ObjectId.TryParse(id, out _)) return BadRequest();
            if (await _productService.GetByIdAsync(id) == null) return NotFound();
            await _productService.DeleteAsync(id);
            return NoContent();
        }

        // POST: /api/products
        [HttpPost]
        public async Task<ActionResult<Product>> Create(
            [FromBody] Product product)
        {
            await _productService.CreateAsync(product);

            return Ok(product);
        }
    }
}
