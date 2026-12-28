import PackageCourseService from "../service/packageCourse.service.js";
declare class PackageCourseController {
    private packageCourseService;
    constructor(packageCourseService: PackageCourseService);
    getCoursesInPackage: import("express").RequestHandler<import("express-serve-static-core").ParamsDictionary, any, any, import("qs").ParsedQs, Record<string, any>>;
    addCourseToPackage: import("express").RequestHandler<import("express-serve-static-core").ParamsDictionary, any, any, import("qs").ParsedQs, Record<string, any>>;
    syncPackageCourses: import("express").RequestHandler<import("express-serve-static-core").ParamsDictionary, any, any, import("qs").ParsedQs, Record<string, any>>;
    updateCoursePosition: import("express").RequestHandler<import("express-serve-static-core").ParamsDictionary, any, any, import("qs").ParsedQs, Record<string, any>>;
    removeCourseFromPackage: import("express").RequestHandler<import("express-serve-static-core").ParamsDictionary, any, any, import("qs").ParsedQs, Record<string, any>>;
}
export default PackageCourseController;
//# sourceMappingURL=packageCourse.controller.d.ts.map