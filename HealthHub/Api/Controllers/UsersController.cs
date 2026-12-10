using HealthHub.Application.Users;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HealthHub.Controller;

[ApiController, Route("api/users"), Authorize(Roles = "Admin")]
public sealed class UsersController : ControllerBase
{
    private readonly UserService _service;
    public UsersController(UserService service) => _service = service;
    [HttpGet]
    public async Task<ActionResult<object>> List([FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default)
    { var result = await _service.ListAsync(page, pageSize, ct); return Ok(new { result.Items, result.Total, Page = page, PageSize = pageSize }); }
    [HttpPost]
    public async Task<ActionResult<UserDto>> Create(CreateUserInput input, CancellationToken ct)
    { var (user, error) = await _service.CreateAsync(input, ct); return error is null ? Created("/api/users", user) : Conflict(new ProblemDetails { Title = error, Status = 409 }); }
    [HttpPost("{id:long}/disable")]
    public async Task<IActionResult> Disable(long id, CancellationToken ct) => await _service.DisableAsync(id, ct) ? NoContent() : NotFound();
    [HttpPut("{id:long}/role")]
    public async Task<IActionResult> AssignRole(long id, [FromBody] string role, CancellationToken ct)
    { var (success, error) = await _service.AssignRoleAsync(id, role, ct); return success ? NoContent() : error == "User was not found." ? NotFound() : BadRequest(new ProblemDetails { Title = error, Status = 400 }); }
}
