using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace APS.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddStudentSocioAcademicProfile : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "StudentSocioAcademicProfiles",
                columns: table => new
                {
                    StudentId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    School = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Sex = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Age = table.Column<float>(type: "real", nullable: false),
                    Address = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Famsize = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Pstatus = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Medu = table.Column<float>(type: "real", nullable: false),
                    Fedu = table.Column<float>(type: "real", nullable: false),
                    Mjob = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Fjob = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Reason = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Guardian = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Traveltime = table.Column<float>(type: "real", nullable: false),
                    Studytime = table.Column<float>(type: "real", nullable: false),
                    Failures = table.Column<float>(type: "real", nullable: false),
                    Schoolsup = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Famsup = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Paid = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Activities = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Nursery = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Higher = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Internet = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Romantic = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Famrel = table.Column<float>(type: "real", nullable: false),
                    Freetime = table.Column<float>(type: "real", nullable: false),
                    Goout = table.Column<float>(type: "real", nullable: false),
                    Dalc = table.Column<float>(type: "real", nullable: false),
                    Walc = table.Column<float>(type: "real", nullable: false),
                    Health = table.Column<float>(type: "real", nullable: false),
                    Absences = table.Column<float>(type: "real", nullable: false),
                    G1 = table.Column<float>(type: "real", nullable: false),
                    G2 = table.Column<float>(type: "real", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StudentSocioAcademicProfiles", x => x.StudentId);
                    table.ForeignKey(
                        name: "FK_StudentSocioAcademicProfiles_Students_StudentId",
                        column: x => x.StudentId,
                        principalTable: "Students",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "StudentSocioAcademicProfiles");
        }
    }
}
